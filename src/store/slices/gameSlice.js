// Slice do Jogo da Velha - gerencia partidas, ranking e IA
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  doc,
  updateDoc,
  setDoc,
  getDoc,
  addDoc,
  deleteDoc,
  where,
  serverTimestamp,
  onSnapshot,
  increment,
} from 'firebase/firestore';
import { ref, set, onValue, remove, get } from 'firebase/database';
import { db, rtdb } from '../../firebase/config';

// Buscar ranking global (top 100)
export const fetchLeaderboard = createAsyncThunk(
  'game/fetchLeaderboard',
  async (_, { rejectWithValue }) => {
    try {
      const q = query(
        collection(db, 'gameRankings'),
        orderBy('points', 'desc'),
        limit(100)
      );

      const snapshot = await getDocs(q);
      const rankings = [];
      snapshot.forEach((docSnap) => {
        rankings.push({ id: docSnap.id, ...docSnap.data() });
      });

      return rankings;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Buscar histórico de partidas
export const fetchMatchHistory = createAsyncThunk(
  'game/fetchMatchHistory',
  async (userId, { rejectWithValue }) => {
    try {
      const q = query(
        collection(db, 'gameMatches'),
        where('players', 'array-contains', userId),
        orderBy('createdAt', 'desc'),
        limit(50)
      );

      const snapshot = await getDocs(q);
      const matches = [];
      snapshot.forEach((docSnap) => {
        matches.push({ id: docSnap.id, ...docSnap.data() });
      });

      return matches;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Criar sala de jogo
export const createGameRoom = createAsyncThunk(
  'game/createRoom',
  async ({ userId, username, userPhoto, mode }, { rejectWithValue }) => {
    try {
      const roomData = {
        hostId: userId,
        hostName: username,
        hostPhoto: userPhoto || '',
        guestId: '',
        guestName: '',
        guestPhoto: '',
        board: Array(9).fill(''),
        currentTurn: userId,
        winner: '',
        status: 'waiting', // waiting, playing, finished
        mode: mode || 'multiplayer', // multiplayer, ai
        aiDifficulty: '',
        chat: [],
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'gameRooms'), roomData);

      // Registrar na lista de salas disponíveis via Realtime Database
      if (mode === 'multiplayer') {
        await set(ref(rtdb, `availableRooms/${docRef.id}`), {
          hostId: userId,
          hostName: username,
          hostPhoto: userPhoto || '',
          createdAt: Date.now(),
        });
      }

      return { id: docRef.id, ...roomData, createdAt: new Date().toISOString() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Entrar em uma sala
export const joinGameRoom = createAsyncThunk(
  'game/joinRoom',
  async ({ roomId, userId, username, userPhoto }, { rejectWithValue }) => {
    try {
      const roomRef = doc(db, 'gameRooms', roomId);
      await updateDoc(roomRef, {
        guestId: userId,
        guestName: username,
        guestPhoto: userPhoto || '',
        status: 'playing',
      });

      // Remover da lista de salas disponíveis
      await remove(ref(rtdb, `availableRooms/${roomId}`));

      const roomSnap = await getDoc(roomRef);
      return { id: roomId, ...roomSnap.data() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Fazer jogada
export const makeMove = createAsyncThunk(
  'game/makeMove',
  async ({ roomId, position, symbol, nextTurn }, { rejectWithValue }) => {
    try {
      const roomRef = doc(db, 'gameRooms', roomId);
      const roomSnap = await getDoc(roomRef);
      const board = [...roomSnap.data().board];
      board[position] = symbol;

      await updateDoc(roomRef, {
        board,
        currentTurn: nextTurn,
      });

      return { roomId, position, symbol, board, nextTurn };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Finalizar partida e atualizar ranking
export const finishGame = createAsyncThunk(
  'game/finishGame',
  async ({ roomId, winnerId, loserId, isDraw, players }, { rejectWithValue }) => {
    try {
      // Atualizar status da sala
      await updateDoc(doc(db, 'gameRooms', roomId), {
        status: 'finished',
        winner: isDraw ? 'draw' : winnerId,
      });

      // Salvar no histórico de partidas
      const roomSnap = await getDoc(doc(db, 'gameRooms', roomId));
      const roomData = roomSnap.data();
      await addDoc(collection(db, 'gameMatches'), {
        players,
        board: roomData.board,
        winner: isDraw ? 'draw' : winnerId,
        hostId: roomData.hostId,
        hostName: roomData.hostName,
        guestId: roomData.guestId,
        guestName: roomData.guestName,
        createdAt: serverTimestamp(),
      });

      // Atualizar ranking dos jogadores
      for (const playerId of players) {
        const rankRef = doc(db, 'gameRankings', playerId);
        const rankSnap = await getDoc(rankRef);

        if (isDraw) {
          if (rankSnap.exists()) {
            await updateDoc(rankRef, {
              draws: increment(1),
              points: increment(3),
              gamesPlayed: increment(1),
            });
          } else {
            await setDoc(rankRef, {
              userId: playerId,
              username: playerId === roomData.hostId ? roomData.hostName : roomData.guestName,
              userPhoto: playerId === roomData.hostId ? roomData.hostPhoto : roomData.guestPhoto,
              wins: 0,
              losses: 0,
              draws: 1,
              points: 3,
              gamesPlayed: 1,
            });
          }
        } else if (playerId === winnerId) {
          if (rankSnap.exists()) {
            await updateDoc(rankRef, {
              wins: increment(1),
              points: increment(10),
              gamesPlayed: increment(1),
            });
          } else {
            await setDoc(rankRef, {
              userId: playerId,
              username: playerId === roomData.hostId ? roomData.hostName : roomData.guestName,
              userPhoto: playerId === roomData.hostId ? roomData.hostPhoto : roomData.guestPhoto,
              wins: 1,
              losses: 0,
              draws: 0,
              points: 10,
              gamesPlayed: 1,
            });
          }
        } else {
          if (rankSnap.exists()) {
            await updateDoc(rankRef, {
              losses: increment(1),
              points: increment(-5),
              gamesPlayed: increment(1),
            });
          } else {
            await setDoc(rankRef, {
              userId: playerId,
              username: playerId === roomData.hostId ? roomData.hostName : roomData.guestName,
              userPhoto: playerId === roomData.hostId ? roomData.hostPhoto : roomData.guestPhoto,
              wins: 0,
              losses: 1,
              draws: 0,
              points: -5,
              gamesPlayed: 1,
            });
          }
        }
      }

      return { roomId, winnerId, isDraw };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const gameSlice = createSlice({
  name: 'game',
  initialState: {
    currentRoom: null,
    leaderboard: [],
    matchHistory: [],
    myStats: { wins: 0, losses: 0, draws: 0, points: 0, gamesPlayed: 0 },
    isLoading: false,
    isSearching: false,
    error: null,
    availableRooms: [],
    lobbyChat: [],
  },
  reducers: {
    setCurrentRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    updateBoard: (state, action) => {
      if (state.currentRoom) {
        state.currentRoom.board = action.payload.board;
        state.currentRoom.currentTurn = action.payload.currentTurn;
      }
    },
    setGameStatus: (state, action) => {
      if (state.currentRoom) {
        state.currentRoom.status = action.payload.status;
        if (action.payload.winner) {
          state.currentRoom.winner = action.payload.winner;
        }
      }
    },
    setSearching: (state, action) => {
      state.isSearching = action.payload;
    },
    setAvailableRooms: (state, action) => {
      state.availableRooms = action.payload;
    },
    addLobbyMessage: (state, action) => {
      state.lobbyChat.push(action.payload);
    },
    clearLobbyChat: (state) => {
      state.lobbyChat = [];
    },
    leaveRoom: (state) => {
      state.currentRoom = null;
    },
    setMyStats: (state, action) => {
      state.myStats = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaderboard.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.leaderboard = action.payload;
      })
      .addCase(fetchLeaderboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchMatchHistory.fulfilled, (state, action) => {
        state.matchHistory = action.payload;
      })
      .addCase(createGameRoom.fulfilled, (state, action) => {
        state.currentRoom = action.payload;
        state.isSearching = false;
      })
      .addCase(joinGameRoom.fulfilled, (state, action) => {
        state.currentRoom = action.payload;
        state.isSearching = false;
      })
      .addCase(makeMove.fulfilled, (state, action) => {
        if (state.currentRoom) {
          state.currentRoom.board = action.payload.board;
          state.currentRoom.currentTurn = action.payload.nextTurn;
        }
      })
      .addCase(finishGame.fulfilled, (state, action) => {
        if (state.currentRoom) {
          state.currentRoom.status = 'finished';
          state.currentRoom.winner = action.payload.isDraw ? 'draw' : action.payload.winnerId;
        }
      });
  },
});

export const {
  setCurrentRoom,
  updateBoard,
  setGameStatus,
  setSearching,
  setAvailableRooms,
  addLobbyMessage,
  clearLobbyChat,
  leaveRoom,
  setMyStats,
} = gameSlice.actions;
export default gameSlice.reducer;
