// Tela de Jogo da Velha - tabuleiro com modo multiplayer e IA
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Animated,
  Platform,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { ref, onValue, remove } from 'firebase/database';
import { db, rtdb } from '../../firebase/config';
import {
  makeMove,
  finishGame,
  joinGameRoom,
  setCurrentRoom,
  leaveRoom,
} from '../../store/slices/gameSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { checkWinner, getAIMove, SCREEN_WIDTH } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const CELL_SIZE = (SCREEN_WIDTH - 80) / 3;

const GamePlayScreen = ({ route, navigation }) => {
  const { roomId, mode, difficulty, isHost } = route.params || {};
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { currentRoom } = useSelector((state) => state.game);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  // Estado local para modo IA
  const [aiBoard, setAiBoard] = useState(Array(9).fill(''));
  const [aiTurn, setAiTurn] = useState('X'); // Jogador é sempre X
  const [aiGameOver, setAiGameOver] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [cellAnimations] = useState(Array(9).fill(null).map(() => new Animated.Value(0)));

  // Chat do lobby
  const [chatMessage, setChatMessage] = useState('');
  const [lobbyMessages, setLobbyMessages] = useState([]);

  // Modo multiplayer: ouvir mudanças na sala
  useEffect(() => {
    if (mode === 'multiplayer' && roomId) {
      const unsubscribe = onSnapshot(doc(db, 'gameRooms', roomId), (docSnap) => {
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() };
          dispatch(setCurrentRoom(data));

          // Verificar vencedor
          if (data.status === 'playing') {
            const result = checkWinner(data.board);
            if (result) {
              handleGameEnd(result, data);
            }
          }
        }
      });

      // Ouvir chat do lobby
      const chatRef = ref(rtdb, `gameChat/${roomId}`);
      const chatUnsub = onValue(chatRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const messages = Object.values(data).sort((a, b) => a.timestamp - b.timestamp);
          setLobbyMessages(messages);
        }
      });

      return () => {
        unsubscribe();
        chatUnsub();
      };
    }
  }, [roomId, mode]);

  // Animação ao colocar peça
  const animateCell = (index) => {
    cellAnimations[index].setValue(0);
    Animated.spring(cellAnimations[index], {
      toValue: 1,
      friction: 4,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  // Modo IA: fazer jogada
  const handleAIMove = useCallback((boardState, humanMoveIndex) => {
    animateCell(humanMoveIndex);

    const result = checkWinner(boardState);
    if (result) {
      setAiGameOver(true);
      setAiResult(result);
      return;
    }

    // IA joga após um pequeno delay
    setTimeout(() => {
      const aiMoveIndex = getAIMove(boardState, difficulty);
      if (aiMoveIndex >= 0) {
        const newBoard = [...boardState];
        newBoard[aiMoveIndex] = 'O';
        setAiBoard(newBoard);
        animateCell(aiMoveIndex);

        const aiResult = checkWinner(newBoard);
        if (aiResult) {
          setAiGameOver(true);
          setAiResult(aiResult);
        } else {
          setAiTurn('X');
        }
      }
    }, 500);
  }, [difficulty, cellAnimations]);

  const handleCellPress = (index) => {
    if (mode === 'ai') {
      if (aiBoard[index] !== '' || aiTurn !== 'X' || aiGameOver) return;

      const newBoard = [...aiBoard];
      newBoard[index] = 'X';
      setAiBoard(newBoard);
      setAiTurn('O');
      handleAIMove(newBoard, index);
    } else {
      // Modo multiplayer
      if (!currentRoom || currentRoom.status !== 'playing') return;
      if (currentRoom.board[index] !== '') return;
      if (currentRoom.currentTurn !== user.uid) return;

      const mySymbol = currentRoom.hostId === user.uid ? 'X' : 'O';
      const nextTurn = currentRoom.hostId === user.uid ? currentRoom.guestId : currentRoom.hostId;

      animateCell(index);
      dispatch(makeMove({
        roomId,
        position: index,
        symbol: mySymbol,
        nextTurn,
      }));
    }
  };

  const handleGameEnd = async (result, roomData) => {
    const players = [roomData.hostId, roomData.guestId].filter(Boolean);
    if (players.length < 2) return;

    let winnerId = '';
    let loserId = '';
    let isDraw = false;

    if (result.winner === 'draw') {
      isDraw = true;
    } else if (result.winner === 'X') {
      winnerId = roomData.hostId;
      loserId = roomData.guestId;
    } else {
      winnerId = roomData.guestId;
      loserId = roomData.hostId;
    }

    dispatch(finishGame({ roomId, winnerId, loserId, isDraw, players }));
  };

  const handleResetAI = () => {
    setAiBoard(Array(9).fill(''));
    setAiTurn('X');
    setAiGameOver(false);
    setAiResult(null);
    cellAnimations.forEach((anim) => anim.setValue(0));
  };

  const handleLeave = () => {
    if (mode === 'multiplayer' && roomId) {
      remove(ref(rtdb, `availableRooms/${roomId}`));
      remove(ref(rtdb, `gameChat/${roomId}`));
    }
    dispatch(leaveRoom());
    navigation.goBack();
  };

  const sendChatMessage = () => {
    if (!chatMessage.trim() || !roomId) return;
    const chatRef = ref(rtdb, `gameChat/${roomId}/${Date.now()}`);
    const { set } = require('firebase/database');
    set(chatRef, {
      userId: user.uid,
      username: user.username || user.displayName,
      text: chatMessage.trim(),
      timestamp: Date.now(),
    });
    setChatMessage('');
  };

  // Determinar tabuleiro e status baseado no modo
  const board = mode === 'ai' ? aiBoard : (currentRoom?.board || Array(9).fill(''));
  const isMyTurn = mode === 'ai'
    ? aiTurn === 'X' && !aiGameOver
    : currentRoom?.currentTurn === user?.uid;
  const gameStatus = mode === 'ai'
    ? (aiGameOver
      ? (aiResult?.winner === 'X' ? 'Você venceu!' : aiResult?.winner === 'O' ? 'IA venceu!' : 'Empate!')
      : (aiTurn === 'X' ? 'Sua vez (X)' : 'IA pensando...'))
    : (currentRoom?.status === 'waiting'
      ? 'Aguardando oponente...'
      : currentRoom?.status === 'finished'
        ? (currentRoom?.winner === 'draw'
          ? 'Empate!'
          : currentRoom?.winner === user?.uid
            ? 'Você venceu!'
            : 'Você perdeu!')
        : isMyTurn
          ? 'Sua vez!'
          : 'Vez do oponente...');

  const isGameOver = mode === 'ai' ? aiGameOver : currentRoom?.status === 'finished';
  const winningLine = mode === 'ai' ? aiResult?.line : null;

  const renderCell = (index) => {
    const value = board[index];
    const isWinningCell = winningLine?.includes(index);

    return (
      <TouchableOpacity
        key={index}
        style={[
          styles.cell,
          { borderColor: colors.border },
          index % 3 !== 2 && { borderRightWidth: 2 },
          index < 6 && { borderBottomWidth: 2 },
          isWinningCell && { backgroundColor: colors.primary + '20' },
        ]}
        onPress={() => handleCellPress(index)}
        disabled={value !== '' || !isMyTurn || isGameOver}
      >
        <Animated.View
          style={{
            transform: [{
              scale: cellAnimations[index].interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 1],
              }),
            }],
          }}
        >
          {value === 'X' && (
            <Text style={[styles.cellText, { color: colors.primary }]}>X</Text>
          )}
          {value === 'O' && (
            <Text style={[styles.cellText, { color: colors.error }]}>O</Text>
          )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabeçalho */}
      <View style={[styles.header, { paddingTop: Platform.OS === 'ios' ? 50 : 10 }]}>
        <TouchableOpacity onPress={handleLeave}>
          <Ionicons name="arrow-back" size={24} color={colors.icon} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {mode === 'ai' ? `IA - ${difficulty === 'easy' ? 'Fácil' : difficulty === 'medium' ? 'Médio' : 'Difícil'}` : 'Multiplayer'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Jogadores */}
      {mode === 'multiplayer' && currentRoom && (
        <View style={styles.playersRow}>
          <View style={[styles.playerCard, isMyTurn && { borderColor: colors.primary, borderWidth: 2 }]}>
            <Avatar uri={user?.photoURL} size={36} name={user?.username} />
            <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
              {user?.username || 'Você'} (X)
            </Text>
          </View>
          <Text style={[styles.vsText, { color: colors.textSecondary }]}>VS</Text>
          <View style={[styles.playerCard, !isMyTurn && currentRoom.status === 'playing' && { borderColor: colors.error, borderWidth: 2 }]}>
            <Avatar uri={currentRoom.guestPhoto} size={36} name={currentRoom.guestName || '?'} />
            <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
              {currentRoom.guestName || 'Aguardando...'} (O)
            </Text>
          </View>
        </View>
      )}

      {/* Status */}
      <Text style={[styles.statusText, {
        color: isGameOver
          ? (gameStatus.includes('venceu') ? colors.success : gameStatus.includes('perdeu') ? colors.error : colors.textSecondary)
          : colors.text,
      }]}>
        {gameStatus}
      </Text>

      {/* Tabuleiro */}
      <View style={styles.boardContainer}>
        <View style={styles.board}>
          <View style={styles.boardRow}>
            {renderCell(0)}
            {renderCell(1)}
            {renderCell(2)}
          </View>
          <View style={styles.boardRow}>
            {renderCell(3)}
            {renderCell(4)}
            {renderCell(5)}
          </View>
          <View style={styles.boardRow}>
            {renderCell(6)}
            {renderCell(7)}
            {renderCell(8)}
          </View>
        </View>
      </View>

      {/* Botões de ação */}
      {isGameOver && (
        <View style={styles.gameOverActions}>
          {mode === 'ai' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={handleResetAI}
            >
              <Ionicons name="refresh" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Jogar Novamente</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}
            onPress={handleLeave}
          >
            <Ionicons name="exit-outline" size={20} color={colors.text} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>Sair</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Chat do lobby (multiplayer) */}
      {mode === 'multiplayer' && (
        <View style={[styles.chatContainer, { borderTopColor: colors.border }]}>
          <FlatList
            data={lobbyMessages}
            renderItem={({ item }) => (
              <View style={styles.chatMessage}>
                <Text style={[styles.chatUsername, { color: colors.primary }]}>
                  {item.username}:
                </Text>
                <Text style={[styles.chatText, { color: colors.text }]}>{item.text}</Text>
              </View>
            )}
            keyExtractor={(item, index) => `chat-${index}`}
            style={styles.chatList}
            inverted={false}
          />
          <View style={styles.chatInputRow}>
            <TextInput
              style={[styles.chatInput, { backgroundColor: colors.searchBackground, color: colors.text }]}
              placeholder="Mensagem..."
              placeholderTextColor={colors.textSecondary}
              value={chatMessage}
              onChangeText={setChatMessage}
            />
            <TouchableOpacity onPress={sendChatMessage} style={styles.chatSend}>
              <Ionicons name="send" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  playersRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
  },
  playerCard: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 10,
    width: '40%',
  },
  playerName: { fontSize: 12, fontWeight: '500', marginTop: 4 },
  vsText: { fontSize: 16, fontWeight: '700' },
  statusText: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
    paddingVertical: 12,
  },
  boardContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  board: {},
  boardRow: { flexDirection: 'row' },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellText: {
    fontSize: CELL_SIZE * 0.6,
    fontWeight: '800',
  },
  gameOverActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  chatContainer: {
    flex: 1,
    borderTopWidth: 1,
    marginTop: 8,
  },
  chatList: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  chatMessage: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  chatUsername: { fontWeight: '600', fontSize: 13, marginRight: 6 },
  chatText: { fontSize: 13, flex: 1 },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
  },
  chatInput: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  chatSend: { marginLeft: 8, padding: 4 },
});

export default GamePlayScreen;
