// Tela de Chat - mensagens em tempo real com texto, foto, vídeo, voz, reações
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebase/config';
import { sendMessage, addMessage, fetchMessages, createConversation } from '../../store/slices/chatSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatTimeAgo } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';
import { watchUserStatus } from '../../firebase/presence';

const ChatScreen = ({ route, navigation }) => {
  const { conversationId: initialConvId, userId: otherUserId, userName, userPhoto } = route.params || {};
  const [messageText, setMessageText] = useState('');
  const [conversationId, setConversationId] = useState(initialConvId);
  const [otherUserOnline, setOtherUserOnline] = useState(false);
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { currentMessages, isLoadingMessages } = useSelector((state) => state.chat);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];
  const flatListRef = useRef(null);

  // Configurar cabeçalho com status online
  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitle}>
          <Avatar uri={userPhoto} size={28} name={userName} />
          <View style={styles.headerTitleText}>
            <Text style={[styles.headerName, { color: colors.text }]}>{userName}</Text>
            <Text style={[styles.headerStatus, { color: otherUserOnline ? colors.online : colors.textSecondary }]}>
              {otherUserOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>
      ),
    });
  }, [navigation, otherUserOnline, userName, userPhoto, colors]);

  // Observar status online do outro usuário
  useEffect(() => {
    if (otherUserId) {
      const unsubscribe = watchUserStatus(otherUserId, (status) => {
        setOtherUserOnline(status.online);
      });
      return () => unsubscribe();
    }
  }, [otherUserId]);

  // Ouvir mensagens em tempo real
  useEffect(() => {
    if (!conversationId) return;

    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          dispatch(addMessage({
            conversationId,
            message: { id: change.doc.id, ...change.doc.data() },
          }));
        }
      });
    });

    return () => unsubscribe();
  }, [conversationId, dispatch]);

  // Carregar mensagens iniciais
  useEffect(() => {
    if (conversationId) {
      dispatch(fetchMessages({ conversationId }));
    }
  }, [conversationId, dispatch]);

  const handleSend = async () => {
    if (!messageText.trim()) return;
    const text = messageText.trim();
    setMessageText('');

    let convId = conversationId;

    // Criar conversa se não existir
    if (!convId && otherUserId) {
      try {
        const result = await dispatch(createConversation({
          participants: [user.uid, otherUserId],
          participantNames: {
            [user.uid]: user.username || user.displayName,
            [otherUserId]: userName,
          },
          participantPhotos: {
            [user.uid]: user.photoURL || '',
            [otherUserId]: userPhoto || '',
          },
        })).unwrap();
        convId = result.id;
        setConversationId(convId);
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível criar a conversa.');
        return;
      }
    }

    dispatch(sendMessage({
      conversationId: convId,
      senderId: user.uid,
      senderName: user.username || user.displayName,
      senderPhoto: user.photoURL || '',
      text,
      mediaType: 'text',
    }));
  };

  const handleSendImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      try {
        const response = await fetch(result.assets[0].uri);
        const blob = await response.blob();
        const filename = `chat/${conversationId}/${Date.now()}.jpg`;
        const storageRef = ref(storage, filename);
        const uploadTask = uploadBytesResumable(storageRef, blob);

        uploadTask.on('state_changed', null, null, async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          const mediaType = result.assets[0].type === 'video' ? 'video' : 'image';

          dispatch(sendMessage({
            conversationId,
            senderId: user.uid,
            senderName: user.username || user.displayName,
            senderPhoto: user.photoURL || '',
            text: '',
            mediaUrl: downloadURL,
            mediaType,
          }));
        });
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível enviar a mídia.');
      }
    }
  };

  const renderMessage = ({ item }) => {
    const isMe = item.senderId === user?.uid;

    return (
      <View style={[styles.messageRow, isMe ? styles.messageRowSelf : styles.messageRowOther]}>
        {!isMe && (
          <Avatar uri={userPhoto} size={24} name={userName} style={styles.messageAvatar} />
        )}
        <View
          style={[
            styles.messageBubble,
            isMe
              ? { backgroundColor: colors.messageBubbleSelf }
              : { backgroundColor: colors.messageBubble },
          ]}
        >
          {item.mediaUrl ? (
            <Image source={{ uri: item.mediaUrl }} style={styles.messageImage} />
          ) : null}
          {item.text ? (
            <Text
              style={[
                styles.messageText,
                { color: isMe ? colors.messageTextSelf : colors.text },
              ]}
            >
              {item.text}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {isLoadingMessages ? (
        <ActivityIndicator style={styles.loader} color={colors.text} />
      ) : (
        <FlatList
          ref={flatListRef}
          data={currentMessages}
          renderItem={renderMessage}
          keyExtractor={(item, index) => item.id || `msg-${index}`}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Avatar uri={userPhoto} size="xl" name={userName} />
              <Text style={[styles.emptyName, { color: colors.text }]}>{userName}</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Envie uma mensagem para iniciar a conversa
              </Text>
            </View>
          }
        />
      )}

      {/* Campo de entrada */}
      <View style={[styles.inputContainer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity style={styles.inputIcon} onPress={handleSendImage}>
          <Ionicons name="camera-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.searchBackground }]}
          placeholder="Mensagem..."
          placeholderTextColor={colors.textSecondary}
          value={messageText}
          onChangeText={setMessageText}
          multiline
          maxLength={2000}
        />
        {messageText.trim() ? (
          <TouchableOpacity onPress={handleSend} style={styles.sendButton}>
            <Text style={[styles.sendButtonText, { color: colors.primary }]}>Enviar</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.inputActions}>
            <TouchableOpacity style={styles.inputIcon}>
              <Ionicons name="mic-outline" size={24} color={colors.icon} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.inputIcon} onPress={handleSendImage}>
              <Ionicons name="image-outline" size={24} color={colors.icon} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerTitle: { flexDirection: 'row', alignItems: 'center' },
  headerTitleText: { marginLeft: 8 },
  headerName: { fontSize: 14, fontWeight: '600' },
  headerStatus: { fontSize: 11 },
  messagesList: { paddingVertical: 8, paddingHorizontal: SPACING.lg },
  messageRow: { flexDirection: 'row', marginBottom: 8, maxWidth: '80%' },
  messageRowSelf: { alignSelf: 'flex-end' },
  messageRowOther: { alignSelf: 'flex-start' },
  messageAvatar: { marginRight: 6, alignSelf: 'flex-end' },
  messageBubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, maxWidth: '100%' },
  messageText: { fontSize: 14, lineHeight: 20 },
  messageImage: { width: 200, height: 200, borderRadius: 12 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderTopWidth: 0.5,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    maxHeight: 100,
    marginHorizontal: 6,
  },
  inputIcon: { padding: 4 },
  inputActions: { flexDirection: 'row' },
  sendButton: { padding: 4 },
  sendButtonText: { fontSize: 14, fontWeight: '600' },
  loader: { paddingTop: 50 },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyName: { fontSize: 18, fontWeight: '600', marginTop: 12 },
  emptyText: { fontSize: 14, marginTop: 4 },
});

export default ChatScreen;
