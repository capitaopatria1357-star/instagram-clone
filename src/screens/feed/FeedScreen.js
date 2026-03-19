// Tela do Feed - feed infinito com posts, stories e interações
import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { fetchFeedPosts, toggleLike, toggleSavePost } from '../../store/slices/feedSlice';
import { fetchStories } from '../../store/slices/storiesSlice';
import { COLORS, SIZES, SPACING } from '../../constants/theme';
import { formatTimeAgo, formatNumber, SCREEN_WIDTH } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const FeedScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { posts, isLoading, isRefreshing, hasMore, lastDoc } = useSelector((state) => state.feed);
  const { userStories, viewedStories } = useSelector((state) => state.stories);
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];
  const [currentImageIndex, setCurrentImageIndex] = useState({});

  useEffect(() => {
    dispatch(fetchFeedPosts({ pageSize: 10 }));
    dispatch(fetchStories());
  }, [dispatch]);

  const handleRefresh = useCallback(() => {
    dispatch(fetchFeedPosts({ pageSize: 10 }));
    dispatch(fetchStories());
  }, [dispatch]);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !isLoading && lastDoc) {
      dispatch(fetchFeedPosts({ lastDoc, pageSize: 10 }));
    }
  }, [dispatch, hasMore, isLoading, lastDoc]);

  const handleLike = useCallback((postId) => {
    if (user?.uid) {
      dispatch(toggleLike({ postId, userId: user.uid }));
    }
  }, [dispatch, user]);

  const handleSave = useCallback((postId) => {
    if (user?.uid) {
      dispatch(toggleSavePost({ postId, userId: user.uid }));
    }
  }, [dispatch, user]);

  // Renderizar item de story na barra horizontal
  const renderStoryItem = ({ item, index }) => {
    const isMyStory = item.userId === user?.uid;
    const hasUnseen = item.stories.some((s) => !viewedStories.includes(s.id));

    return (
      <TouchableOpacity
        style={styles.storyItem}
        onPress={() => navigation.navigate('StoryViewer', { userIndex: index })}
      >
        <Avatar
          uri={item.userPhoto}
          size="story"
          showStoryRing
          hasUnseenStory={hasUnseen}
          name={item.username}
        />
        <Text
          style={[styles.storyUsername, { color: colors.text }]}
          numberOfLines={1}
        >
          {isMyStory ? 'Seu story' : item.username}
        </Text>
      </TouchableOpacity>
    );
  };

  // Cabeçalho com stories
  const renderStoriesHeader = () => (
    <View style={[styles.storiesContainer, { borderBottomColor: colors.separator }]}>
      <FlatList
        data={[
          // Botão "Seu Story" no início
          ...(userStories.find((u) => u.userId === user?.uid)
            ? []
            : [{
                userId: user?.uid,
                username: user?.username || 'Você',
                userPhoto: user?.photoURL,
                stories: [],
                isAddButton: true,
              }]),
          ...userStories,
        ]}
        renderItem={({ item, index }) => {
          if (item.isAddButton) {
            return (
              <TouchableOpacity
                style={styles.storyItem}
                onPress={() => navigation.navigate('CreateStory')}
              >
                <View style={styles.addStoryContainer}>
                  <Avatar uri={item.userPhoto} size="story" name="Você" />
                  <View style={[styles.addStoryBadge, { backgroundColor: colors.primary }]}>
                    <Ionicons name="add" size={14} color="#FFFFFF" />
                  </View>
                </View>
                <Text
                  style={[styles.storyUsername, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Seu story
                </Text>
              </TouchableOpacity>
            );
          }
          return renderStoryItem({ item, index });
        }}
        keyExtractor={(item) => item.userId || 'add'}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesList}
      />
    </View>
  );

  // Renderizar post individual
  const renderPost = ({ item: post }) => {
    const isLiked = post.likes?.includes(user?.uid);
    const isSaved = user?.savedPosts?.includes(post.id);
    const images = post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : []);
    const currentIdx = currentImageIndex[post.id] || 0;

    return (
      <View style={[styles.postContainer, { backgroundColor: colors.background }]}>
        {/* Cabeçalho do post */}
        <TouchableOpacity
          style={styles.postHeader}
          onPress={() => navigation.navigate('UserProfile', { userId: post.userId })}
        >
          <Avatar uri={post.userPhoto} size="sm" name={post.username} />
          <View style={styles.postHeaderText}>
            <Text style={[styles.postUsername, { color: colors.text }]}>
              {post.username}
            </Text>
            {post.location && (
              <Text style={[styles.postLocation, { color: colors.textSecondary }]}>
                {post.location}
              </Text>
            )}
          </View>
          <TouchableOpacity>
            <Ionicons name="ellipsis-horizontal" size={20} color={colors.icon} />
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Imagem/vídeo do post */}
        {images.length > 0 ? (
          <View>
            <FlatList
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setCurrentImageIndex((prev) => ({ ...prev, [post.id]: idx }));
              }}
              renderItem={({ item: imageUrl }) => (
                <Image
                  source={{ uri: imageUrl }}
                  style={styles.postImage}
                  resizeMode="cover"
                />
              )}
              keyExtractor={(item, index) => `${post.id}-img-${index}`}
            />
            {/* Indicador de carrossel */}
            {images.length > 1 && (
              <View style={styles.carouselIndicator}>
                {images.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.indicatorDot,
                      { backgroundColor: idx === currentIdx ? colors.primary : colors.textTertiary },
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.postImage, { backgroundColor: colors.separator, justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="image-outline" size={48} color={colors.textSecondary} />
          </View>
        )}

        {/* Ações do post */}
        <View style={styles.postActions}>
          <View style={styles.postActionsLeft}>
            <TouchableOpacity
              onPress={() => handleLike(post.id)}
              style={styles.actionButton}
            >
              <Ionicons
                name={isLiked ? 'heart' : 'heart-outline'}
                size={26}
                color={isLiked ? colors.like : colors.icon}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('Comments', { postId: post.id })}
            >
              <Ionicons name="chatbubble-outline" size={24} color={colors.icon} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Feather name="send" size={22} color={colors.icon} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => handleSave(post.id)}>
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color={colors.icon}
            />
          </TouchableOpacity>
        </View>

        {/* Curtidas */}
        {post.likes?.length > 0 && (
          <Text style={[styles.likesCount, { color: colors.text }]}>
            {formatNumber(post.likes.length)} curtida{post.likes.length !== 1 ? 's' : ''}
          </Text>
        )}

        {/* Legenda */}
        {post.caption && (
          <View style={styles.captionContainer}>
            <Text style={[styles.captionText, { color: colors.text }]}>
              <Text style={styles.captionUsername}>{post.username}</Text>{' '}
              {post.caption}
            </Text>
          </View>
        )}

        {/* Comentários */}
        {post.commentsCount > 0 && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Comments', { postId: post.id })}
          >
            <Text style={[styles.viewComments, { color: colors.textSecondary }]}>
              Ver todos os {post.commentsCount} comentários
            </Text>
          </TouchableOpacity>
        )}

        {/* Tempo */}
        <Text style={[styles.postTime, { color: colors.textSecondary }]}>
          {formatTimeAgo(post.createdAt)}
        </Text>
      </View>
    );
  };

  // Cabeçalho do app (Instagram header)
  const renderHeader = () => (
    <View style={[styles.header, { backgroundColor: colors.headerBackground, borderBottomColor: colors.separator }]}>
      <Text style={[styles.headerLogo, { color: colors.text }]}>Instagram</Text>
      <View style={styles.headerIcons}>
        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => navigation.navigate('Notifications')}
        >
          <Ionicons name="heart-outline" size={26} color={colors.icon} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => navigation.navigate('DirectMessages')}
        >
          <Feather name="send" size={24} color={colors.icon} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {renderHeader()}
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderStoriesHeader}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          isLoading ? (
            <ActivityIndicator style={styles.loader} color={colors.text} />
          ) : null
        }
        ListEmptyComponent={
          !isLoading && !isRefreshing ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="camera-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhuma publicação ainda
              </Text>
              <TouchableOpacity
                style={[styles.createPostButton, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('CreatePost')}
              >
                <Text style={styles.createPostButtonText}>Criar publicação</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 50 : 10,
    paddingBottom: 10,
    borderBottomWidth: 0.5,
  },
  headerLogo: {
    fontSize: 28,
    fontWeight: '500',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontStyle: 'italic',
  },
  headerIcons: {
    flexDirection: 'row',
  },
  headerIcon: {
    marginLeft: 20,
  },
  storiesContainer: {
    borderBottomWidth: 0.5,
    paddingVertical: 8,
  },
  storiesList: {
    paddingHorizontal: 8,
  },
  storyItem: {
    alignItems: 'center',
    marginHorizontal: 6,
    width: 72,
  },
  storyUsername: {
    fontSize: 11,
    marginTop: 4,
    textAlign: 'center',
  },
  addStoryContainer: {
    position: 'relative',
  },
  addStoryBadge: {
    position: 'absolute',
    bottom: 0,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  postContainer: {
    marginBottom: 8,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  postHeaderText: {
    flex: 1,
    marginLeft: 10,
  },
  postUsername: {
    fontWeight: '600',
    fontSize: 13,
  },
  postLocation: {
    fontSize: 11,
    marginTop: 1,
  },
  postImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
  },
  carouselIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  indicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 3,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  postActionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    marginRight: 14,
  },
  likesCount: {
    fontWeight: '600',
    fontSize: 13,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  captionContainer: {
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  captionText: {
    fontSize: 13,
    lineHeight: 18,
  },
  captionUsername: {
    fontWeight: '600',
  },
  viewComments: {
    fontSize: 13,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  postTime: {
    fontSize: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  loader: {
    paddingVertical: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  createPostButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  createPostButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default FeedScreen;
