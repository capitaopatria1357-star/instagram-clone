// Configuração do Firebase
// Substitua os valores abaixo pelas credenciais do seu projeto Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "SUA_API_KEY_AQUI",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "SEU_SENDER_ID",
  appId: "SEU_APP_ID",
  measurementId: "SEU_MEASUREMENT_ID",
  databaseURL: "https://SEU_PROJETO-default-rtdb.firebaseio.com",
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Autenticação com persistência
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Firestore (banco de dados principal)
const db = getFirestore(app);

// Realtime Database (presença online, ranking, jogo)
const rtdb = getDatabase(app);

// Storage (upload de mídia)
const storage = getStorage(app);

export { app, auth, db, rtdb, storage };
export default app;
