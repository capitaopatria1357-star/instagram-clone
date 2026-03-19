// Slice do feed - gerencia posts, curtidas, comentários e salvos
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
  deleteDoc,
  serverTimestamp,
  getDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../firebase/config';

// Buscar posts do feed
export const fetchFeedPosts = createAsyncThunk(
  'feed/fetchPosts',
  async ({ lastDoc = null, pageSize = 10 }, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const userId = auth.user?.uid;
      let q;

      if (lastDoc) {
        q = query(
          collection(db, 'posts'),
          orderBy('createdAt', 'desc'),
          startAfter(lastDoc),
          limit(pageSize)
        );
      } else {
        q = query(
          collection(db, 'posts'),
          orderBy('createdAt', 'desc'),
          limit(pageSize)
        );
      }

      const snapshot = await getDocs(q);
      const posts = [];
      let newLastDoc = null;

      snapshot.forEach((docSnap) => {
        posts.push({ id: docSnap.id, ...docSnap.data() });
        newLastDoc = docSnap;
      });

      return {
        posts,
        lastDoc: newLastDoc ? posts[posts.length - 1]?.createdAt : null,
        hasMore: snapshot.size === pageSize,
        isRefresh: !lastDoc,
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Curtir/descurtir post
export const toggleLike = createAsyncThunk(
  'feed/toggleLike',
  async ({ postId, userId }, { rejectWithValue }) => {
    try {
      const postRef = doc(db, 'posts', postId);
      const postSnap = await getDoc(postRef);
      const postData = postSnap.data();
      const isLiked = postData.likes?.includes(userId);

      await updateDoc(postRef, {
        likes: isLiked ? arrayRemove(userId) : arrayUnion(userId),
      });

      return { postId, userId, isLiked: !isLiked };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Adicionar comentário
export const addComment = createAsyncThunk(
  'feed/addComment',
  async ({ postId, userId, username, userPhoto, text }, { rejectWithValue }) => {
    try {
      const commentData = {
        userId,
        username,
        userPhoto: userPhoto || '',
        text,
        likes: [],
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(
        collection(db, 'posts', postId, 'comments'),
        commentData
      );

      await updateDoc(doc(db, 'posts', postId), {
        commentsCount: (await getDoc(doc(db, 'posts', postId))).data().commentsCount + 1 || 1,
      });

      return {
        postId,
        comment: { id: docRef.id, ...commentData, createdAt: new Date().toISOString() },
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Salvar/remover post dos salvos
export const toggleSavePost = createAsyncThunk(
  'feed/toggleSave',
  async ({ postId, userId }, { rejectWithValue }) => {
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      const isSaved = userSnap.data().savedPosts?.includes(postId);

      await updateDoc(userRef, {
        savedPosts: isSaved ? arrayRemove(postId) : arrayUnion(postId),
      });

      return { postId, isSaved: !isSaved };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Criar novo post
export const createPost = createAsyncThunk(
  'feed/createPost',
  async (postData, { rejectWithValue }) => {
    try {
      const newPost = {
        ...postData,
        likes: [],
        commentsCount: 0,
        shares: 0,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'posts'), newPost);

      // Atualizar contagem de posts do usuário
      const userRef = doc(db, 'users', postData.userId);
      const userSnap = await getDoc(userRef);
      await updateDoc(userRef, {
        posts: (userSnap.data().posts || 0) + 1,
      });

      return { id: docRef.id, ...newPost, createdAt: new Date().toISOString() };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const feedSlice = createSlice({
  name: 'feed',
  initialState: {
    posts: [],
    isLoading: false,
    isRefreshing: false,
    error: null,
    lastDoc: null,
    hasMore: true,
    savedPosts: [],
    currentComments: [],
    isLoadingComments: false,
  },
  reducers: {
    clearFeed: (state) => {
      state.posts = [];
      state.lastDoc = null;
      state.hasMore = true;
    },
    updatePostInFeed: (state, action) => {
      const index = state.posts.findIndex((p) => p.id === action.payload.id);
      if (index !== -1) {
        state.posts[index] = { ...state.posts[index], ...action.payload };
      }
    },
    addPostToFeed: (state, action) => {
      state.posts.unshift(action.payload);
    },
    setComments: (state, action) => {
      state.currentComments = action.payload;
    },
    addCommentToList: (state, action) => {
      state.currentComments.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeedPosts.pending, (state, action) => {
        if (action.meta.arg.lastDoc) {
          state.isLoading = true;
        } else {
          state.isRefreshing = true;
        }
      })
      .addCase(fetchFeedPosts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isRefreshing = false;
        if (action.payload.isRefresh) {
          state.posts = action.payload.posts;
        } else {
          state.posts = [...state.posts, ...action.payload.posts];
        }
        state.lastDoc = action.payload.lastDoc;
        state.hasMore = action.payload.hasMore;
      })
      .addCase(fetchFeedPosts.rejected, (state, action) => {
        state.isLoading = false;
        state.isRefreshing = false;
        state.error = action.payload;
      })
      .addCase(toggleLike.fulfilled, (state, action) => {
        const { postId, userId, isLiked } = action.payload;
        const post = state.posts.find((p) => p.id === postId);
        if (post) {
          if (isLiked) {
            if (!post.likes) post.likes = [];
            post.likes.push(userId);
          } else {
            post.likes = (post.likes || []).filter((id) => id !== userId);
          }
        }
      })
      .addCase(toggleSavePost.fulfilled, (state, action) => {
        const { postId, isSaved } = action.payload;
        if (isSaved) {
          state.savedPosts.push(postId);
        } else {
          state.savedPosts = state.savedPosts.filter((id) => id !== postId);
        }
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.posts.unshift(action.payload);
      })
      .addCase(addComment.fulfilled, (state, action) => {
        const post = state.posts.find((p) => p.id === action.payload.postId);
        if (post) {
          post.commentsCount = (post.commentsCount || 0) + 1;
        }
        state.currentComments.push(action.payload.comment);
      });
  },
});

export const {
  clearFeed,
  updatePostInFeed,
  addPostToFeed,
  setComments,
  addCommentToList,
} = feedSlice.actions;
export default feedSlice.reducer;
