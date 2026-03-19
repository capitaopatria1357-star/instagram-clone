// Tela de Notificações - likes, comentários, follows, DMs
import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { fetchNotifications, markAsRead } from '../../store/slices/notificationsSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatTimeAgo } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const NotificationsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { items, isLoading } = useSelector((state) => state.notifications);
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  useEffect(() => {
    if (user?.uid) {
      dispatch(fetchNotifications(user.uid));
    }
  }, [dispatch, user?.uid]);

  const getNotificationText = (notif) => {
    switch (notif.type) {
      case 'like':
        return 'curtiu sua publicação.';
      case 'comment':
        return `comentou: ${notif.text}`;
      case 'follow':
        return 'começou a seguir você.';
      case 'mention':
        return 'mencionou você em um comentário.';
      case 'dm':
        return 'enviou uma mensagem.';
      default:
        return 'interagiu com você.';
    }
  };

  const handleNotificationPress = (notif) => {
    dispatch(markAsRead(notif.id));

    switch (notif.type) {
      case 'like':
      case 'comment':
      case 'mention':
        if (notif.postId) {
          navigation.navigate('Comments', { postId: notif.postId });
        }
        break;
      case 'follow':
        navigation.navigate('UserProfile', { userId: notif.senderId });
        break;
      case 'dm':
        navigation.navigate('Chat', {
          userId: notif.senderId,
          userName: notif.senderName,
          userPhoto: notif.senderPhoto,
        });
        break;
    }
  };

  const renderNotification = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.notificationItem,
        !item.read && { backgroundColor: colors.primaryDark + '10' },
      ]}
      onPress={() => handleNotificationPress(item)}
    >
      <Avatar uri={item.senderPhoto} size="md" name={item.senderName} />
      <View style={styles.notificationContent}>
        <Text style={[styles.notificationText, { color: colors.text }]}>
          <Text style={styles.username}>{item.senderName}</Text>{' '}
          {getNotificationText(item)}{' '}
          <Text style={[styles.time, { color: colors.textSecondary }]}>
            {formatTimeAgo(item.createdAt)}
          </Text>
        </Text>
      </View>
      {(item.type === 'like' || item.type === 'comment') && item.postId && (
        <View style={styles.postThumbnail}>
          <Ionicons name="image-outline" size={20} color={colors.textSecondary} />
        </View>
      )}
      {item.type === 'follow' && (
        <TouchableOpacity
          style={[styles.followBackButton, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.followBackText}>Seguir</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  // Separar notificações por período
  const todayNotifs = items.filter((n) => {
    const date = new Date(n.createdAt);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  });

  const thisWeekNotifs = items.filter((n) => {
    const date = new Date(n.createdAt);
    const today = new Date();
    const weekAgo = new Date(today - 7 * 24 * 60 * 60 * 1000);
    return date > weekAgo && date.toDateString() !== today.toDateString();
  });

  const olderNotifs = items.filter((n) => {
    const date = new Date(n.createdAt);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return date <= weekAgo;
  });

  const sections = [];
  if (todayNotifs.length > 0) sections.push({ title: 'Hoje', data: todayNotifs });
  if (thisWeekNotifs.length > 0) sections.push({ title: 'Esta semana', data: thisWeekNotifs });
  if (olderNotifs.length > 0) sections.push({ title: 'Anteriores', data: olderNotifs });

  const flatData = [];
  sections.forEach((section) => {
    flatData.push({ type: 'header', title: section.title, id: `header-${section.title}` });
    section.data.forEach((item) => flatData.push({ type: 'notification', ...item }));
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={flatData}
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return (
              <Text style={[styles.sectionHeader, { color: colors.text }]}>
                {item.title}
              </Text>
            );
          }
          return renderNotification({ item });
        }}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => user?.uid && dispatch(fetchNotifications(user.uid))}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="heart-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Atividade
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Quando alguém curtir ou comentar, você verá aqui.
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
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: SPACING.lg,
    paddingTop: 16,
    paddingBottom: 8,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  notificationContent: { flex: 1, marginLeft: 12 },
  notificationText: { fontSize: 13, lineHeight: 18 },
  username: { fontWeight: '600' },
  time: { fontSize: 12 },
  postThumbnail: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  followBackButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
  },
  followBackText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', paddingTop: 100 },
  emptyTitle: { fontSize: 20, fontWeight: '300', marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },
  loader: { paddingTop: 50 },
});

export default NotificationsScreen;
