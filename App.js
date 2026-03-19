// Ponto de entrada principal do aplicativo Instagram Clone
import React, { useEffect } from 'react';
import { StatusBar, Appearance, LogBox } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Provider, useSelector, useDispatch } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import { store, persistor } from './src/store';
import AppNavigator from './src/navigation/AppNavigator';
import { auth, db } from './src/firebase/config';
import { setUser, setInitialized } from './src/store/slices/authSlice';
import { setAutoTheme } from './src/store/slices/uiSlice';
import { setupPresence } from './src/firebase/presence';
import { COLORS } from './src/constants/theme';

// Ignorar avisos de desenvolvimento que não afetam o funcionamento
LogBox.ignoreLogs([
  'AsyncStorage has been extracted',
  'Setting a timer',
  'Non-serializable values',
]);

// Componente interno que usa Redux
const AppContent = () => {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const isAutoTheme = useSelector((state) => state.ui.isAutoTheme);
  const colors = COLORS[theme];

  // Detectar mudança automática de tema (modo claro/escuro do sistema)
  useEffect(() => {
    if (isAutoTheme) {
      const subscription = Appearance.addChangeListener(({ colorScheme }) => {
        dispatch(setAutoTheme(colorScheme || 'light'));
      });
      return () => subscription?.remove?.();
    }
  }, [isAutoTheme, dispatch]);

  // Ouvir estado de autenticação do Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Buscar dados completos do usuário no Firestore
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          const userData = userDoc.exists() ? userDoc.data() : {};

          dispatch(setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            ...userData,
          }));

          // Configurar sistema de presença online
          setupPresence(firebaseUser.uid);
        } catch (error) {
          console.log('Erro ao carregar dados do usuário:', error);
          dispatch(setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          }));
        }
      } else {
        dispatch(setUser(null));
      }
    });

    return () => unsubscribe();
  }, [dispatch]);

  return (
    <NavigationContainer>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <AppNavigator />
    </NavigationContainer>
  );
};

// Componente raiz do aplicativo
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <AppContent />
        </PersistGate>
      </Provider>
    </GestureHandlerRootView>
  );
}
