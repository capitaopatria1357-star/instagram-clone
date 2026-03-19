// Slice de UI - gerencia tema (claro/escuro) e estados visuais
import { createSlice } from '@reduxjs/toolkit';
import { Appearance } from 'react-native';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: Appearance.getColorScheme() || 'light',
    isAutoTheme: true,
    tabBarVisible: true,
    modalVisible: false,
    modalType: null,
    modalData: null,
    toastMessage: '',
    toastVisible: false,
  },
  reducers: {
    setTheme: (state, action) => {
      state.theme = action.payload;
      state.isAutoTheme = false;
    },
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      state.isAutoTheme = false;
    },
    setAutoTheme: (state, action) => {
      state.theme = action.payload;
      state.isAutoTheme = true;
    },
    setTabBarVisible: (state, action) => {
      state.tabBarVisible = action.payload;
    },
    showModal: (state, action) => {
      state.modalVisible = true;
      state.modalType = action.payload.type;
      state.modalData = action.payload.data || null;
    },
    hideModal: (state) => {
      state.modalVisible = false;
      state.modalType = null;
      state.modalData = null;
    },
    showToast: (state, action) => {
      state.toastMessage = action.payload;
      state.toastVisible = true;
    },
    hideToast: (state) => {
      state.toastVisible = false;
      state.toastMessage = '';
    },
  },
});

export const {
  setTheme,
  toggleTheme,
  setAutoTheme,
  setTabBarVisible,
  showModal,
  hideModal,
  showToast,
  hideToast,
} = uiSlice.actions;
export default uiSlice.reducer;
