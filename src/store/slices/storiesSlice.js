// Slice de Stories - gerencia stories dos usuários
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  collection,
  query,
  orderBy,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

// Buscar stories ativos (últimas 24h)
export const fetchStories = createAsyncThunk(
  'stories/fetchStories',
  async (_, { rejectWithValue }) => {
    try {
      const twentyFourHoursAgo = Timestamp.fromDate(
        new Date(Date.now() - 24 * 60 * 60 * 1000)
      );

      const q = query(
        collection(db, 'stories'),
        where('createdAt', '>=', twentyFourHoursAgo),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const storiesMap = {};

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const userId = data.userId;
        if (!storiesMap[userId]) {
          storiesMap[userId] = {
            userId,
            username: data.username,
            userPhoto: data.userPhoto || '',
            stories: [],
          };
        }
        storiesMap[userId].stories.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        });
      });

      return Object.values(storiesMap);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Criar novo story
export const createStory = createAsyncThunk(
  'stories/createStory',
  async ({ userId, username, userPhoto, mediaUrl, mediaType, text, stickers }, { rejectWithValue }) => {
    try {
      const storyData = {
        userId,
        username,
        userPhoto: userPhoto || '',
        mediaUrl,
        mediaType: mediaType || 'image',
        text: text || '',
        stickers: stickers || [],
        viewers: [],
        replies: [],
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 24 * 60 * 60 * 1000)),
      };

      const docRef = await addDoc(collection(db, 'stories'), storyData);
      return { id: docRef.id, ...storyData, createdAt: new Date().toISOString() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const storiesSlice = createSlice({
  name: 'stories',
  initialState: {
    userStories: [],
    isLoading: false,
    error: null,
    viewedStories: [],
    currentStoryIndex: 0,
    currentUserIndex: 0,
  },
  reducers: {
    markStoryViewed: (state, action) => {
      if (!state.viewedStories.includes(action.payload)) {
        state.viewedStories.push(action.payload);
      }
    },
    setCurrentStoryIndex: (state, action) => {
      state.currentStoryIndex = action.payload;
    },
    setCurrentUserIndex: (state, action) => {
      state.currentUserIndex = action.payload;
    },
    clearViewedStories: (state) => {
      state.viewedStories = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStories.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchStories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.userStories = action.payload;
      })
      .addCase(fetchStories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(createStory.fulfilled, (state, action) => {
        const story = action.payload;
        const userIndex = state.userStories.findIndex(
          (u) => u.userId === story.userId
        );
        if (userIndex !== -1) {
          state.userStories[userIndex].stories.unshift(story);
        } else {
          state.userStories.unshift({
            userId: story.userId,
            username: story.username,
            userPhoto: story.userPhoto,
            stories: [story],
          });
        }
      });
  },
});

export const {
  markStoryViewed,
  setCurrentStoryIndex,
  setCurrentUserIndex,
  clearViewedStories,
} = storiesSlice.actions;
export default storiesSlice.reducer;
