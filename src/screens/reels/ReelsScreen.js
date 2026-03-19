// Tela de Reels - vídeos curtos com scroll vertical
import React, { useEffect, useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { fetchReels, toggleReelLike } from '../../store/slices/reelsSlice';
import { COLORS } from '../../constants/theme';
import { formatNumber, SCREEN_WIDTH, SCREEN_HEIGHT } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const ReelsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { reels, isLoading, hasMore } = useSelector((state) => state.reels);
  const { user } = useSelector((state) => state.auth);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    dispatch(fetchReels({ pageSize: 10 }));
  }, [dispatch]);

  const handleLike = useCallback((reelId) => {
    if (user?.uid) {
      dispatch(toggleReelLike({ reelId, userId: user.uid }));
    }
  }, [dispatch, user]);

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index || 0);
    }
  }).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 80 }).current;

  const renderReel = ({ item: reel, index }) => {
    const isLiked = reel.likes?.includes(user?.uid);

    return (
      <View style={styles.reelContainer}>
        {/* Vídeo/Imagem do reel */}
        {reel.thumbnailUrl || reel.mediaUrl ? (
          <Image
            source={{ uri: reel.thumbnailUrl || reel.mediaUrl }}
            style={styles.reelMedia}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.reelMedia, styles.reelPlaceholder]}>
            <Ionicons name="videocam-outline" size={64} color="rgba(255,255,255,0.5)" />
          </View>
        )}

        {/* Overlay escuro */}
        <View style={styles.overlay} />

        {/* Botões laterais */}
        <View style={styles.sideActions}>
          <TouchableOpacity
            style={styles.sideAction}
            onPress={() => handleLike(reel.id)}
          >
            <Ionicons
              name={isLiked ? 'heart' : 'heart-outline'}
              size={28}
              color={isLiked ? '#ED4956' : '#FFFFFF'}
            />
            <Text style={styles.sideActionText}>
              {formatNumber(reel.likes?.length || 0)}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sideAction}
            onPress={() => navigation.navigate('Comments', { postId: reel.id })}
          >
            <Ionicons name="chatbubble-outline" size={26} color="#FFFFFF" />
            <Text style={styles.sideActionText}>
              {formatNumber(reel.commentsCount || 0)}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sideAction}>
            <Feather name="send" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.sideAction}>
            <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Informações do reel (parte inferior) */}
        <View style={styles.reelInfo}>
          <TouchableOpacity
            style={styles.reelUser}
            onPress={() => navigation.navigate('UserProfile', { userId: reel.userId })}
          >
            <Avatar uri={reel.userPhoto} size={32} name={reel.username} />
            <Text style={styles.reelUsername}>{reel.username}</Text>
            <TouchableOpacity style={styles.followButton}>
              <Text style={styles.followButtonText}>Seguir</Text>
            </TouchableOpacity>
          </TouchableOpacity>

          {reel.caption ? (
            <Text style={styles.reelCaption} numberOfLines={2}>
              {reel.caption}
            </Text>
          ) : null}

          {reel.audioName && (
            <View style={styles.audioInfo}>
              <Ionicons name="musical-notes" size={14} color="#FFFFFF" />
              <Text style={styles.audioName} numberOfLines={1}>
                {reel.audioName}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Reels</Text>
        <TouchableOpacity onPress={() => navigation.navigate('CreatePost', { type: 'reel' })}>
          <Ionicons name="camera-outline" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={reels}
        renderItem={renderReel}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_HEIGHT - 80}
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="videocam-outline" size={64} color="rgba(255,255,255,0.5)" />
              <Text style={styles.emptyText}>Nenhum reel disponível</Text>
            </View>
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  reelContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 80,
    backgroundColor: '#000000',
    position: 'relative',
  },
  reelMedia: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  reelPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  sideActions: {
    position: 'absolute',
    right: 12,
    bottom: 100,
    alignItems: 'center',
  },
  sideAction: {
    alignItems: 'center',
    marginBottom: 20,
  },
  sideActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  reelInfo: {
    position: 'absolute',
    bottom: 16,
    left: 12,
    right: 60,
  },
  reelUser: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  reelUsername: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 8,
  },
  followButton: {
    borderWidth: 1,
    borderColor: '#FFFFFF',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginLeft: 10,
  },
  followButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  reelCaption: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  audioInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  audioName: {
    color: '#FFFFFF',
    fontSize: 12,
    marginLeft: 6,
    flex: 1,
  },
  loaderContainer: {
    height: SCREEN_HEIGHT - 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    height: SCREEN_HEIGHT - 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 16,
    marginTop: 16,
  },
});

export default ReelsScreen;
