// Tela de Lista de Seguidores/Seguindo
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSelector } from 'react-redux';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { COLORS, SPACING } from '../../constants/theme';
import Avatar from '../../components/common/Avatar';

const FollowListScreen = ({ route, navigation }) => {
  const { userId, type } = route.params;
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];
  const { user: currentUser } = useSelector((state) => state.auth);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, [userId, type]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) return;

      const userData = userDoc.data();
      const userIds = type === 'followers' ? userData.followers || [] : userData.following || [];

      const usersList = [];
      for (const uid of userIds) {
        const uDoc = await getDoc(doc(db, 'users', uid));
        if (uDoc.exists()) {
          usersList.push({ id: uDoc.id, ...uDoc.data() });
        }
      }
      setUsers(usersList);
    } catch (error) {
      console.log('Erro ao buscar lista:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderUser = ({ item }) => {
    const isFollowing = currentUser?.following?.includes(item.id || item.uid);

    return (
      <TouchableOpacity
        style={styles.userItem}
        onPress={() => navigation.navigate('UserProfile', { userId: item.uid || item.id })}
      >
        <Avatar uri={item.photoURL} size="md" name={item.username} />
        <View style={styles.userInfo}>
          <Text style={[styles.username, { color: colors.text }]}>{item.username}</Text>
          <Text style={[styles.fullName, { color: colors.textSecondary }]}>
            {item.fullName || item.displayName}
          </Text>
        </View>
        {item.uid !== currentUser?.uid && item.id !== currentUser?.uid && (
          <TouchableOpacity
            style={[
              styles.followButton,
              isFollowing
                ? { backgroundColor: colors.inputBackground, borderColor: colors.border, borderWidth: 1 }
                : { backgroundColor: colors.primary },
            ]}
          >
            <Text style={[styles.followButtonText, { color: isFollowing ? colors.text : '#FFFFFF' }]}>
              {isFollowing ? 'Seguindo' : 'Seguir'}
            </Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.text} />
      ) : (
        <FlatList
          data={users}
          renderItem={renderUser}
          keyExtractor={(item) => item.id || item.uid}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Nenhum usuário encontrado
            </Text>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
  },
  userInfo: { flex: 1, marginLeft: 12 },
  username: { fontWeight: '600', fontSize: 14 },
  fullName: { fontSize: 13, marginTop: 1 },
  followButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
  },
  followButtonText: { fontSize: 13, fontWeight: '600' },
  loader: { paddingTop: 50 },
  emptyText: { textAlign: 'center', paddingTop: 50, fontSize: 14 },
});

export default FollowListScreen;
