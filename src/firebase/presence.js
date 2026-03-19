// Sistema de presença online - mostra quem está online em tempo real
import { ref, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { doc, updateDoc, serverTimestamp as firestoreTimestamp } from 'firebase/firestore';
import { rtdb, db } from './config';

// Configurar presença do usuário (online/offline)
export const setupPresence = (userId) => {
  if (!userId) return () => {};

  const userStatusRef = ref(rtdb, `status/${userId}`);
  const connectedRef = ref(rtdb, '.info/connected');

  const unsubscribe = onValue(connectedRef, (snapshot) => {
    if (snapshot.val() === false) return;

    // Quando desconectar, marcar como offline
    onDisconnect(userStatusRef).set({
      online: false,
      lastSeen: serverTimestamp(),
    });

    // Marcar como online
    set(userStatusRef, {
      online: true,
      lastSeen: serverTimestamp(),
    });

    // Atualizar no Firestore também
    updateDoc(doc(db, 'users', userId), {
      online: true,
      lastSeen: firestoreTimestamp(),
    }).catch(() => {});
  });

  return () => {
    unsubscribe();
    set(userStatusRef, {
      online: false,
      lastSeen: serverTimestamp(),
    });
  };
};

// Observar status de um usuário específico
export const watchUserStatus = (userId, callback) => {
  if (!userId) return () => {};
  const userStatusRef = ref(rtdb, `status/${userId}`);
  return onValue(userStatusRef, (snapshot) => {
    const data = snapshot.val();
    callback(data || { online: false, lastSeen: null });
  });
};

// Observar todos os usuários online
export const watchOnlineUsers = (callback) => {
  const statusRef = ref(rtdb, 'status');
  return onValue(statusRef, (snapshot) => {
    const data = snapshot.val() || {};
    const onlineUsers = Object.entries(data)
      .filter(([_, status]) => status.online)
      .map(([userId]) => userId);
    callback(onlineUsers);
  });
};
