// Tela de Perfil - foto, bio, posts, highlights, seguidores/seguindo
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { logout } from '../../store/slices/authSlice';
import { COLORS, SPACING, SIZES } from '../../constants/theme';
import { formatNumber, SCREEN_WIDTH } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const GRID_ITEM_SIZE = (SCREEN_WIDTH - 4) / 3;

const ProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];
  const [userPosts, setUserPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('grid');

  useEffect(() => {
    fetchUserPosts();
  }, [user?.uid]);

  const fetchUserPosts = async () => {
    if (!user?.uid) return;
    setIsLoading(true);
    try {
      const q = query(
        collection(db, 'posts'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const posts = [];
      snapshot.forEach((doc) => {
        posts.push({ id: doc.id, ...doc.data() });
      });
      setUserPosts(posts);
    } catch (error) {
      console.log('Erro ao buscar posts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  const renderGridItem = ({ item }) => {
    const mediaUrl = item.mediaUrls?.[0] || item.mediaUrl;
    return (
      <TouchableOpacity
        style={styles.gridItem}
        onPress={() => navigation.navigate('Comments', { postId: item.id })}
      >
        {mediaUrl ? (
          <Image source={{ uri: mediaUrl }} style={styles.gridImage} />
        ) : (
          <View style={[styles.gridPlaceholder, { backgroundColor: colors.separator }]}>
            <Ionicons name="image-outline" size={24} color={colors.textSecondary} />
          </View>
        )}
        {item.mediaUrls?.length > 1 && (
          <View style={styles.carouselBadge}>
            <Ionicons name="copy-outline" size={14} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View>
      {/* Cabeçalho com nome e ações */}
      <View style={[styles.topBar, { paddingTop: Platform.OS === 'ios' ? 50 : 10 }]}>
        <View style={styles.topBarLeft}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.text} />
          <Text style={[styles.topBarUsername, { color: colors.text }]}>
            {user?.username || user?.displayName || 'Usuário'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.text} />
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.topBarIcon}
            onPress={() => navigation.navigate('CreatePost')}
          >
            <Ionicons name="add-outline" size={28} color={colors.icon} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.topBarIcon}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="menu-outline" size={28} color={colors.icon} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Informações do perfil */}
      <View style={styles.profileInfo}>
        <Avatar
          uri={user?.photoURL}
          size="profile"
          name={user?.username || user?.displayName}
        />
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {formatNumber(user?.posts || userPosts.length || 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Publicações</Text>
          </View>
          <TouchableOpacity
            style={styles.statItem}
            onPress={() => navigation.navigate('FollowList', {
              userId: user?.uid,
              title: 'Seguidores',
              type: 'followers',
            })}
          >
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {formatNumber(user?.followers?.length || 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Seguidores</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statItem}
            onPress={() => navigation.navigate('FollowList', {
              userId: user?.uid,
              title: 'Seguindo',
              type: 'following',
            })}
          >
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {formatNumber(user?.following?.length || 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Seguindo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Nome e bio */}
      <View style={styles.bioContainer}>
        <Text style={[styles.fullName, { color: colors.text }]}>
          {user?.fullName || user?.displayName || ''}
        </Text>
        {user?.bio ? (
          <Text style={[styles.bio, { color: colors.text }]}>{user.bio}</Text>
        ) : null}
        {user?.website ? (
          <Text style={[styles.website, { color: colors.link }]}>{user.website}</Text>
        ) : null}
      </View>

      {/* Botões de ação */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.editButton, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}
          onPress={() => navigation.navigate('EditProfile')}
        >
          <Text style={[styles.editButtonText, { color: colors.text }]}>Editar perfil</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.shareButton, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}
        >
          <Text style={[styles.editButtonText, { color: colors.text }]}>Compartilhar perfil</Text>
        </TouchableOpacity>
      </View>

      {/* Abas: Grid / Tags */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'grid' && { borderBottomColor: colors.text, borderBottomWidth: 1 }]}
          onPress={() => setActiveTab('grid')}
        >
          <Ionicons
            name="grid-outline"
            size={24}
            color={activeTab === 'grid' ? colors.icon : colors.iconInactive}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'tagged' && { borderBottomColor: colors.text, borderBottomWidth: 1 }]}
          onPress={() => setActiveTab('tagged')}
        >
          <Ionicons
            name="person-outline"
            size={24}
            color={activeTab === 'tagged' ? colors.icon : colors.iconInactive}
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={activeTab === 'grid' ? userPosts : []}
        renderItem={renderGridItem}
        keyExtractor={(item) => item.id}
        numColumns={3}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator style={styles.loader} color={colors.text} />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="camera-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {activeTab === 'grid' ? 'Compartilhe fotos' : 'Fotos com você'}
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {activeTab === 'grid'
                  ? 'Quando você compartilhar fotos, elas aparecerão no seu perfil.'
                  : 'Quando as pessoas marcarem você em fotos, elas aparecerão aqui.'}
              </Text>
            </View>
          )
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 8,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBarUsername: {
    fontSize: 22,
    fontWeight: '700',
    marginHorizontal: 4,
  },
  topBarRight: {
    flexDirection: 'row',
  },
  topBarIcon: {
    marginLeft: 16,
  },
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
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  bioContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
  },
  fullName: {
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 2,
  },
  bio: {
    fontSize: 14,
    lineHeight: 18,
  },
  website: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
    gap: 8,
  },
  editButton: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  shareButton: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  editButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  gridItem: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    margin: 0.5,
  },
  gridImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  gridPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  loader: {
    paddingTop: 50,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '300',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default ProfileScreen;
