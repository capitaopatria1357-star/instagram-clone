// Slice de Reels - gerencia vídeos curtos
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  addDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

// Buscar reels
export const fetchReels = createAsyncThunk(
  'reels/fetchReels',
  async ({ lastDoc = null, pageSize = 10 }, { rejectWithValue }) => {
    try {
      let q;
      if (lastDoc) {
        q = query(
          collection(db, 'reels'),
          orderBy('createdAt', 'desc'),
          startAfter(lastDoc),
          limit(pageSize)
        );
      } else {
        q = query(
          collection(db, 'reels'),
          orderBy('createdAt', 'desc'),
          limit(pageSize)
        );
      }

      const snapshot = await getDocs(q);
      const reels = [];
      snapshot.forEach((docSnap) => {
        reels.push({ id: docSnap.id, ...docSnap.data() });
      });

      return {
        reels,
        hasMore: snapshot.size === pageSize,
        isRefresh: !lastDoc,
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Curtir/descurtir reel
export const toggleReelLike = createAsyncThunk(
  'reels/toggleLike',
  async ({ reelId, userId }, { rejectWithValue }) => {
    try {
      const reelRef = doc(db, 'reels', reelId);
      const reelSnap = await getDoc(reelRef);
      const isLiked = reelSnap.data().likes?.includes(userId);

      await updateDoc(reelRef, {
        likes: isLiked ? arrayRemove(userId) : arrayUnion(userId),
      });

      return { reelId, userId, isLiked: !isLiked };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Criar novo reel
export const createReel = createAsyncThunk(
  'reels/createReel',
  async (reelData, { rejectWithValue }) => {
    try {
      const newReel = {
        ...reelData,
        likes: [],
        commentsCount: 0,
        shares: 0,
        views: 0,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'reels'), newReel);
      return { id: docRef.id, ...newReel, createdAt: new Date().toISOString() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const reelsSlice = createSlice({
  name: 'reels',
  initialState: {
    reels: [],
    isLoading: false,
    error: null,
    hasMore: true,
    currentIndex: 0,
  },
  reducers: {
    setCurrentReelIndex: (state, action) => {
      state.currentIndex = action.payload;
    },
    clearReels: (state) => {
      state.reels = [];
      state.hasMore = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReels.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchReels.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload.isRefresh) {
          state.reels = action.payload.reels;
        } else {
          state.reels = [...state.reels, ...action.payload.reels];
        }
        state.hasMore = action.payload.hasMore;
      })
      .addCase(fetchReels.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(toggleReelLike.fulfilled, (state, action) => {
        const { reelId, userId, isLiked } = action.payload;
        const reel = state.reels.find((r) => r.id === reelId);
        if (reel) {
          if (isLiked) {
            if (!reel.likes) reel.likes = [];
            reel.likes.push(userId);
          } else {
            reel.likes = (reel.likes || []).filter((id) => id !== userId);
          }
        }
      })
      .addCase(createReel.fulfilled, (state, action) => {
        state.reels.unshift(action.payload);
      });
  },
});

export const { setCurrentReelIndex, clearReels } = reelsSlice.actions;
export default reelsSlice.reducer;
