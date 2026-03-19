// Tela de Perfil de outro usuário - com botão seguir/deixar de seguir
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  collection,
  query,
  where,
  getDocs,
  orderBy,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { updateUserData } from '../../store/slices/authSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatNumber, SCREEN_WIDTH } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const GRID_ITEM_SIZE = (SCREEN_WIDTH - 4) / 3;

const UserProfileScreen = ({ route, navigation }) => {
  const { userId } = route.params;
  const dispatch = useDispatch();
  const { user: currentUser } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  const [profileUser, setProfileUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = { id: userDoc.id, ...userDoc.data() };
        setProfileUser(userData);
        setIsFollowing(currentUser?.following?.includes(userId) || false);
        navigation.setOptions({ title: userData.username || '' });
      }

      const q = query(
        collection(db, 'posts'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const posts = [];
      snapshot.forEach((docSnap) => {
        posts.push({ id: docSnap.id, ...docSnap.data() });
      });
      setUserPosts(posts);
    } catch (error) {
      console.log('Erro ao buscar perfil:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser?.uid) return;
    try {
      const isCurrentlyFollowing = isFollowing;
      setIsFollowing(!isCurrentlyFollowing);

      // Atualizar seguindo do usuário atual
      await updateDoc(doc(db, 'users', currentUser.uid), {
        following: isCurrentlyFollowing ? arrayRemove(userId) : arrayUnion(userId),
      });

      // Atualizar seguidores do perfil visitado
      await updateDoc(doc(db, 'users', userId), {
        followers: isCurrentlyFollowing ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid),
      });

      // Atualizar estado local
      dispatch(updateUserData({
        following: isCurrentlyFollowing
          ? (currentUser.following || []).filter((id) => id !== userId)
          : [...(currentUser.following || []), userId],
      }));

      // Atualizar perfil exibido
      setProfileUser((prev) => ({
        ...prev,
        followers: isCurrentlyFollowing
          ? (prev.followers || []).filter((id) => id !== currentUser.uid)
          : [...(prev.followers || []), currentUser.uid],
      }));
    } catch (error) {
      setIsFollowing(!isFollowing);
      console.log('Erro ao seguir/deixar de seguir:', error);
    }
  };

  const handleMessage = () => {
    navigation.navigate('Chat', {
      userId: profileUser.uid || profileUser.id,
      userName: profileUser.username,
      userPhoto: profileUser.photoURL,
    });
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  if (!profileUser) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>
          Usuário não encontrado
        </Text>
      </View>
    );
  }

  const renderGridItem = ({ item }) => {
    const mediaUrl = item.mediaUrls?.[0] || item.mediaUrl;
    return (
      <TouchableOpacity style={styles.gridItem}>
        {mediaUrl ? (
          <Image source={{ uri: mediaUrl }} style={styles.gridImage} />
        ) : (
          <View style={[styles.gridPlaceholder, { backgroundColor: colors.separator }]}>
            <Ionicons name="image-outline" size={24} color={colors.textSecondary} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View>
      {/* Informações do perfil */}
      <View style={styles.profileInfo}>
        <Avatar uri={profileUser.photoURL} size="profile" name={profileUser.username} />
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {formatNumber(userPosts.length || 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Publicações</Text>
          </View>
          <TouchableOpacity
            style={styles.statItem}
            onPress={() => navigation.navigate('FollowList', {
              userId,
              title: 'Seguidores',
              type: 'followers',
            })}
          >
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {formatNumber(profileUser.followers?.length || 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Seguidores</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statItem}
            onPress={() => navigation.navigate('FollowList', {
              userId,
              title: 'Seguindo',
              type: 'following',
            })}
          >
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {formatNumber(profileUser.following?.length || 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Seguindo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bio */}
      <View style={styles.bioContainer}>
        <Text style={[styles.fullName, { color: colors.text }]}>
          {profileUser.fullName || profileUser.displayName || ''}
        </Text>
        {profileUser.bio ? (
          <Text style={[styles.bio, { color: colors.text }]}>{profileUser.bio}</Text>
        ) : null}
      </View>

      {/* Botões de ação */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[
            styles.followButton,
            isFollowing
              ? { backgroundColor: colors.inputBackground, borderColor: colors.border, borderWidth: 1 }
              : { backgroundColor: colors.primary },
          ]}
          onPress={handleFollow}
        >
          <Text style={[
            styles.followButtonText,
            { color: isFollowing ? colors.text : '#FFFFFF' },
          ]}>
            {isFollowing ? 'Seguindo' : 'Seguir'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.messageButton, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}
          onPress={handleMessage}
        >
          <Text style={[styles.followButtonText, { color: colors.text }]}>Mensagem</Text>
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border, borderTopColor: colors.border }]}>
        <TouchableOpacity style={[styles.tab, { borderBottomColor: colors.text, borderBottomWidth: 1 }]}>
          <Ionicons name="grid-outline" size={24} color={colors.icon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab}>
          <Ionicons name="person-outline" size={24} color={colors.iconInactive} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={userPosts}
        renderItem={renderGridItem}
        keyExtractor={(item) => item.id}
        numColumns={3}
        ListHeaderComponent={renderHeader}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16 },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 16,
  },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 12, marginTop: 2 },
  bioContainer: { paddingHorizontal: SPACING.lg, paddingBottom: 12 },
  fullName: { fontWeight: '600', fontSize: 14, marginBottom: 2 },
  bio: { fontSize: 14, lineHeight: 18 },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
    gap: 8,
  },
  followButton: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageButton: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  followButtonText: { fontSize: 13, fontWeight: '600' },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderTopWidth: 0.5,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  gridItem: { width: GRID_ITEM_SIZE, height: GRID_ITEM_SIZE, margin: 0.5 },
  gridImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  gridPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default UserProfileScreen;
