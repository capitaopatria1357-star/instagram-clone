// Slice de Notificações - gerencia notificações push e in-app
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  doc,
  updateDoc,
  where,
  serverTimestamp,
  addDoc,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

// Buscar notificações
export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async (userId, { rejectWithValue }) => {
    try {
      const q = query(
        collection(db, 'notifications'),
        where('recipientId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(50)
      );

      const snapshot = await getDocs(q);
      const notifications = [];
      snapshot.forEach((docSnap) => {
        notifications.push({ id: docSnap.id, ...docSnap.data() });
      });

      return notifications;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Marcar notificação como lida
export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (notificationId, { rejectWithValue }) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
      });
      return notificationId;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Criar notificação
export const createNotification = createAsyncThunk(
  'notifications/create',
  async ({ recipientId, senderId, senderName, senderPhoto, type, postId, text }, { rejectWithValue }) => {
    try {
      const notifData = {
        recipientId,
        senderId,
        senderName,
        senderPhoto: senderPhoto || '',
        type, // 'like', 'comment', 'follow', 'mention', 'dm'
        postId: postId || '',
        text: text || '',
        read: false,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'notifications'), notifData);
      return { id: docRef.id, ...notifData, createdAt: new Date().toISOString() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    isLoading: false,
    error: null,
    unreadCount: 0,
    pushToken: null,
  },
  reducers: {
    addNotification: (state, action) => {
      state.items.unshift(action.payload);
      if (!action.payload.read) {
        state.unreadCount += 1;
      }
    },
    setPushToken: (state, action) => {
      state.pushToken = action.payload;
    },
    clearNotifications: (state) => {
      state.items = [];
      state.unreadCount = 0;
    },
    updateUnreadCount: (state) => {
      state.unreadCount = state.items.filter((n) => !n.read).length;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
        state.unreadCount = action.payload.filter((n) => !n.read).length;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(markAsRead.fulfilled, (state, action) => {
        const notif = state.items.find((n) => n.id === action.payload);
        if (notif) {
          notif.read = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      });
  },
});

export const {
  addNotification,
  setPushToken,
  clearNotifications,
  updateUnreadCount,
} = notificationsSlice.actions;
export default notificationsSlice.reducer;
