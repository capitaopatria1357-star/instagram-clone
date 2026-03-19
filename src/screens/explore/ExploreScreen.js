// Tela Explore - pesquisa de usuários e grid de conteúdo
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { COLORS, SPACING } from '../../constants/theme';
import { SCREEN_WIDTH } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const GRID_GAP = 2;
const GRID_ITEM_SIZE = (SCREEN_WIDTH - GRID_GAP * 2) / 3;

const ExploreScreen = ({ navigation }) => {
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [explorePosts, setExplorePosts] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  // Buscar posts para o explore
  useEffect(() => {
    const fetchExplorePosts = async () => {
      setIsLoading(true);
      try {
        const q = query(
          collection(db, 'posts'),
          orderBy('createdAt', 'desc'),
          limit(30)
        );
        const snapshot = await getDocs(q);
        const posts = [];
        snapshot.forEach((doc) => {
          posts.push({ id: doc.id, ...doc.data() });
        });
        setExplorePosts(posts);
      } catch (error) {
        console.log('Erro ao buscar posts do explore:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchExplorePosts();
  }, []);

  // Pesquisar usuários
  const handleSearch = useCallback(async (text) => {
    setSearchText(text);
    if (text.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const q = query(
        collection(db, 'users'),
        where('username', '>=', text.toLowerCase()),
        where('username', '<=', text.toLowerCase() + '\uf8ff'),
        limit(20)
      );
      const snapshot = await getDocs(q);
      const users = [];
      snapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      setSearchResults(users);
    } catch (error) {
      console.log('Erro na pesquisa:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Renderizar resultado de pesquisa
  const renderSearchResult = ({ item }) => (
    <TouchableOpacity
      style={styles.searchResultItem}
      onPress={() => navigation.navigate('UserProfile', { userId: item.uid || item.id })}
    >
      <Avatar uri={item.photoURL} size="md" name={item.username} />
      <View style={styles.searchResultText}>
        <Text style={[styles.searchResultUsername, { color: colors.text }]}>
          {item.username}
        </Text>
        <Text style={[styles.searchResultName, { color: colors.textSecondary }]}>
          {item.fullName || item.displayName}
        </Text>
      </View>
    </TouchableOpacity>
  );

  // Renderizar item do grid do explore
  const renderGridItem = ({ item, index }) => {
    const isLargeItem = index % 10 === 0 || index % 10 === 6;
    const mediaUrl = item.mediaUrls?.[0] || item.mediaUrl;

    return (
      <TouchableOpacity
        style={[
          styles.gridItem,
          isLargeItem && styles.gridItemLarge,
        ]}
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
            <Ionicons name="copy-outline" size={16} color="#FFFFFF" />
          </View>
        )}
        {item.mediaType === 'video' && (
          <View style={styles.videoBadge}>
            <Ionicons name="play" size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Barra de pesquisa */}
      <View style={[styles.searchContainer, { paddingTop: Platform.OS === 'ios' ? 50 : 10 }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.searchBackground }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Pesquisar"
            placeholderTextColor={colors.textSecondary}
            value={searchText}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => {
              setSearchText('');
              setSearchResults([]);
            }}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Resultados de pesquisa ou grid do explore */}
      {searchText.length > 0 ? (
        <FlatList
          data={searchResults}
          renderItem={renderSearchResult}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.searchResults}
          ListEmptyComponent={
            isSearching ? (
              <ActivityIndicator style={styles.loader} color={colors.text} />
            ) : (
              <Text style={[styles.noResults, { color: colors.textSecondary }]}>
                Nenhum resultado encontrado
              </Text>
            )
          }
        />
      ) : (
        <FlatList
          data={explorePosts}
          renderItem={renderGridItem}
          keyExtractor={(item) => item.id}
          numColumns={3}
          contentContainerStyle={styles.grid}
          ListEmptyComponent={
            isLoading ? (
              <ActivityIndicator style={styles.loader} color={colors.text} />
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="compass-outline" size={64} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  Explore conteúdos
                </Text>
              </View>
            )
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 36,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    height: '100%',
  },
  searchResults: {
    paddingVertical: 8,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
  },
  searchResultText: {
    marginLeft: 12,
    flex: 1,
  },
  searchResultUsername: {
    fontWeight: '600',
    fontSize: 14,
  },
  searchResultName: {
    fontSize: 13,
    marginTop: 1,
  },
  grid: {
    paddingTop: 2,
  },
  gridItem: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    margin: 1,
  },
  gridItemLarge: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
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
    top: 8,
    right: 8,
  },
  videoBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  loader: {
    paddingTop: 50,
  },
  noResults: {
    textAlign: 'center',
    paddingTop: 50,
    fontSize: 14,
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
  },
});

export default ExploreScreen;
