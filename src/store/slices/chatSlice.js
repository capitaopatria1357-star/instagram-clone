// Slice de Chat/Direct Messages - gerencia conversas em tempo real
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  where,
  serverTimestamp,
  onSnapshot,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

// Buscar conversas do usuário
export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async (userId, { rejectWithValue }) => {
    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', userId),
        orderBy('lastMessageAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const conversations = [];
      snapshot.forEach((docSnap) => {
        conversations.push({ id: docSnap.id, ...docSnap.data() });
      });

      return conversations;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Buscar mensagens de uma conversa
export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({ conversationId, messageLimit = 50 }, { rejectWithValue }) => {
    try {
      const q = query(
        collection(db, 'conversations', conversationId, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(messageLimit)
      );

      const snapshot = await getDocs(q);
      const messages = [];
      snapshot.forEach((docSnap) => {
        messages.push({ id: docSnap.id, ...docSnap.data() });
      });

      return { conversationId, messages: messages.reverse() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Enviar mensagem
export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ conversationId, senderId, senderName, senderPhoto, text, mediaUrl, mediaType, replyTo }, { rejectWithValue }) => {
    try {
      const messageData = {
        senderId,
        senderName,
        senderPhoto: senderPhoto || '',
        text: text || '',
        mediaUrl: mediaUrl || '',
        mediaType: mediaType || 'text',
        replyTo: replyTo || null,
        reactions: [],
        read: false,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(
        collection(db, 'conversations', conversationId, 'messages'),
        messageData
      );

      // Atualizar última mensagem da conversa
      await updateDoc(doc(db, 'conversations', conversationId), {
        lastMessage: text || (mediaType === 'image' ? '📷 Foto' : mediaType === 'video' ? '🎥 Vídeo' : '🎤 Áudio'),
        lastMessageAt: serverTimestamp(),
        lastMessageBy: senderId,
      });

      return {
        conversationId,
        message: { id: docRef.id, ...messageData, createdAt: new Date().toISOString() },
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Criar nova conversa
export const createConversation = createAsyncThunk(
  'chat/createConversation',
  async ({ participants, participantNames, participantPhotos }, { rejectWithValue }) => {
    try {
      const conversationData = {
        participants,
        participantNames,
        participantPhotos: participantPhotos || {},
        lastMessage: '',
        lastMessageAt: serverTimestamp(),
        lastMessageBy: '',
        createdAt: serverTimestamp(),
        isGroup: participants.length > 2,
        groupName: '',
        groupPhoto: '',
        typing: {},
      };

      const docRef = await addDoc(collection(db, 'conversations'), conversationData);
      return { id: docRef.id, ...conversationData, createdAt: new Date().toISOString() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    currentMessages: [],
    currentConversationId: null,
    isLoading: false,
    isLoadingMessages: false,
    error: null,
    unreadCount: 0,
    typingUsers: {},
  },
  reducers: {
    setCurrentConversation: (state, action) => {
      state.currentConversationId = action.payload;
    },
    addMessage: (state, action) => {
      const { conversationId, message } = action.payload;
      if (state.currentConversationId === conversationId) {
        const exists = state.currentMessages.find((m) => m.id === message.id);
        if (!exists) {
          state.currentMessages.push(message);
        }
      }
    },
    updateConversation: (state, action) => {
      const index = state.conversations.findIndex((c) => c.id === action.payload.id);
      if (index !== -1) {
        state.conversations[index] = { ...state.conversations[index], ...action.payload };
      }
    },
    setTyping: (state, action) => {
      state.typingUsers = action.payload;
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
    clearMessages: (state) => {
      state.currentMessages = [];
      state.currentConversationId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.conversations = action.payload;
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.isLoadingMessages = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoadingMessages = false;
        state.currentMessages = action.payload.messages;
        state.currentConversationId = action.payload.conversationId;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.isLoadingMessages = false;
        state.error = action.payload;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.currentMessages.push(action.payload.message);
        const conv = state.conversations.find(
          (c) => c.id === action.payload.conversationId
        );
        if (conv) {
          conv.lastMessage = action.payload.message.text;
          conv.lastMessageAt = action.payload.message.createdAt;
        }
      })
      .addCase(createConversation.fulfilled, (state, action) => {
        state.conversations.unshift(action.payload);
        state.currentConversationId = action.payload.id;
      });
  },
});

export const {
  setCurrentConversation,
  addMessage,
  updateConversation,
  setTyping,
  setUnreadCount,
  clearMessages,
} = chatSlice.actions;
export default chatSlice.reducer;
