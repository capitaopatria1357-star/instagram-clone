// Tela de Mensagens Diretas - lista de conversas
import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { fetchConversations } from '../../store/slices/chatSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatTimeAgo } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const DirectMessagesScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { conversations, isLoading } = useSelector((state) => state.chat);
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  useEffect(() => {
    if (user?.uid) {
      dispatch(fetchConversations(user.uid));
    }
  }, [dispatch, user?.uid]);

  const getOtherParticipant = (conv) => {
    if (!conv.participants || !user?.uid) return {};
    const otherId = conv.participants.find((id) => id !== user.uid);
    return {
      id: otherId,
      name: conv.participantNames?.[otherId] || 'Usuário',
      photo: conv.participantPhotos?.[otherId] || '',
    };
  };

  const renderConversation = ({ item }) => {
    const other = getOtherParticipant(item);
    const isUnread = item.lastMessageBy !== user?.uid && !item.read;

    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => navigation.navigate('Chat', {
          conversationId: item.id,
          userId: other.id,
          userName: other.name,
          userPhoto: other.photo,
        })}
      >
        <Avatar
          uri={other.photo}
          size="lg"
          name={other.name}
          showOnline
          isOnline={false}
        />
        <View style={styles.conversationInfo}>
          <Text
            style={[
              styles.conversationName,
              { color: colors.text },
              isUnread && styles.unreadText,
            ]}
          >
            {other.name}
          </Text>
          <Text
            style={[
              styles.lastMessage,
              { color: isUnread ? colors.text : colors.textSecondary },
              isUnread && styles.unreadText,
            ]}
            numberOfLines={1}
          >
            {item.lastMessage || 'Nenhuma mensagem'}
            {item.lastMessageAt ? ` · ${formatTimeAgo(item.lastMessageAt)}` : ''}
          </Text>
        </View>
        <TouchableOpacity style={styles.cameraButton}>
          <Ionicons name="camera-outline" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabeçalho */}
      <View style={[styles.header, { borderBottomColor: colors.separator }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.icon} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {user?.username || 'Mensagens'}
        </Text>
        <TouchableOpacity>
          <Feather name="edit" size={22} color={colors.icon} />
        </TouchableOpacity>
      </View>

      {/* Pesquisar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: colors.searchBackground }]}>
          <Ionicons name="search" size={16} color={colors.textSecondary} />
          <Text style={[styles.searchPlaceholder, { color: colors.textSecondary }]}>
            Pesquisar
          </Text>
        </View>
      </View>

      {/* Lista de conversas */}
      <FlatList
        data={conversations}
        renderItem={renderConversation}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => user?.uid && dispatch(fetchConversations(user.uid))}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Feather name="send" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Suas mensagens
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Envie mensagens privadas para amigos
              </Text>
            </View>
          ) : (
            <ActivityIndicator style={styles.loader} color={colors.text} />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  searchContainer: { paddingHorizontal: SPACING.lg, paddingVertical: 8 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 36,
  },
  searchPlaceholder: { marginLeft: 8, fontSize: 14 },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  conversationInfo: { flex: 1, marginLeft: 12 },
  conversationName: { fontSize: 14, fontWeight: '400' },
  lastMessage: { fontSize: 13, marginTop: 2 },
  unreadText: { fontWeight: '700' },
  cameraButton: { padding: 4 },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyTitle: { fontSize: 20, fontWeight: '300', marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 14 },
  loader: { paddingTop: 50 },
});

export default DirectMessagesScreen;
