// Tela principal do Jogo da Velha - menu com opções de jogo
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { fetchLeaderboard, fetchMatchHistory, createGameRoom } from '../../store/slices/gameSlice';
import { doc, getDoc } from 'firebase/firestore';
import { ref, onValue } from 'firebase/database';
import { db, rtdb } from '../../firebase/config';
import { COLORS, SPACING } from '../../constants/theme';
import { formatNumber } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const GameScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { leaderboard, myStats, isLoading } = useSelector((state) => state.game);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    dispatch(fetchLeaderboard());
    if (user?.uid) {
      dispatch(fetchMatchHistory(user.uid));
      fetchMyStats();
    }

    // Observar quantidade de salas disponíveis
    const roomsRef = ref(rtdb, 'availableRooms');
    const unsubscribe = onValue(roomsRef, (snapshot) => {
      const data = snapshot.val();
      setOnlineCount(data ? Object.keys(data).length : 0);
    });

    return () => unsubscribe();
  }, [dispatch, user?.uid]);

  const fetchMyStats = async () => {
    try {
      const rankDoc = await getDoc(doc(db, 'gameRankings', user.uid));
      if (rankDoc.exists()) {
        dispatch({ type: 'game/setMyStats', payload: rankDoc.data() });
      }
    } catch (error) {
      console.log('Erro ao buscar estatísticas:', error);
    }
  };

  const handleMultiplayer = async () => {
    try {
      const result = await dispatch(createGameRoom({
        userId: user.uid,
        username: user.username || user.displayName,
        userPhoto: user.photoURL || '',
        mode: 'multiplayer',
      })).unwrap();

      navigation.navigate('GamePlay', {
        roomId: result.id,
        mode: 'multiplayer',
        isHost: true,
      });
    } catch (error) {
      console.log('Erro ao criar sala:', error);
    }
  };

  const handleAI = (difficulty) => {
    navigation.navigate('GamePlay', {
      mode: 'ai',
      difficulty,
    });
  };

  // Top 3 do ranking
  const top3 = leaderboard.slice(0, 3);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabeçalho */}
      <View style={[styles.header, { paddingTop: Platform.OS === 'ios' ? 50 : 10 }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Jogo da Velha</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => navigation.navigate('GameRanking')}
          >
            <Ionicons name="trophy-outline" size={24} color={colors.icon} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => navigation.navigate('GameHistory')}
          >
            <Ionicons name="time-outline" size={24} color={colors.icon} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Minhas estatísticas */}
      <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.statsTitle, { color: colors.text }]}>Suas Estatísticas</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.success }]}>
              {myStats.wins || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Vitórias</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.error }]}>
              {myStats.losses || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Derrotas</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.textSecondary }]}>
              {myStats.draws || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Empates</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {myStats.points || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Pontos</Text>
          </View>
        </View>
      </View>

      {/* Modo Multiplayer */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Multiplayer</Text>
      <TouchableOpacity
        style={[styles.modeButton, { backgroundColor: colors.primary }]}
        onPress={handleMultiplayer}
      >
        <View style={styles.modeButtonContent}>
          <Ionicons name="people" size={28} color="#FFFFFF" />
          <View style={styles.modeButtonText}>
            <Text style={styles.modeButtonTitle}>Jogar Online</Text>
            <Text style={styles.modeButtonSubtitle}>
              {onlineCount > 0
                ? `${onlineCount} sala${onlineCount > 1 ? 's' : ''} disponíve${onlineCount > 1 ? 'is' : 'l'}`
                : 'Criar sala e aguardar oponente'}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Modo IA */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Jogar contra IA</Text>

      <TouchableOpacity
        style={[styles.aiButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => handleAI('easy')}
      >
        <View style={styles.aiButtonContent}>
          <View style={[styles.difficultyBadge, { backgroundColor: '#58C322' }]}>
            <Text style={styles.difficultyText}>F</Text>
          </View>
          <Text style={[styles.aiButtonTitle, { color: colors.text }]}>Fácil</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.aiButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => handleAI('medium')}
      >
        <View style={styles.aiButtonContent}>
          <View style={[styles.difficultyBadge, { backgroundColor: '#F5A623' }]}>
            <Text style={styles.difficultyText}>M</Text>
          </View>
          <Text style={[styles.aiButtonTitle, { color: colors.text }]}>Médio</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.aiButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => handleAI('hard')}
      >
        <View style={styles.aiButtonContent}>
          <View style={[styles.difficultyBadge, { backgroundColor: '#ED4956' }]}>
            <Text style={styles.difficultyText}>D</Text>
          </View>
          <Text style={[styles.aiButtonTitle, { color: colors.text }]}>Difícil</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      {/* Top 3 Ranking */}
      <View style={styles.rankingPreview}>
        <View style={styles.rankingHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
            Top Ranking
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('GameRanking')}>
            <Text style={[styles.seeAllText, { color: colors.primary }]}>Ver todos</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <ActivityIndicator style={styles.loader} color={colors.text} />
        ) : (
          top3.map((player, index) => (
            <View key={player.id} style={[styles.rankingItem, { borderBottomColor: colors.border }]}>
              <Text style={[styles.rankPosition, { color: index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : '#CD7F32' }]}>
                #{index + 1}
              </Text>
              <Avatar uri={player.userPhoto} size="sm" name={player.username} />
              <Text style={[styles.rankUsername, { color: colors.text }]}>
                {player.username}
              </Text>
              <Text style={[styles.rankPoints, { color: colors.primary }]}>
                {formatNumber(player.points)} pts
              </Text>
            </View>
          ))
        )}

        {top3.length === 0 && !isLoading && (
          <Text style={[styles.emptyRanking, { color: colors.textSecondary }]}>
            Nenhum jogador no ranking ainda
          </Text>
        )}
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 24, fontWeight: '700' },
  headerIcons: { flexDirection: 'row' },
  headerIcon: { marginLeft: 16 },
  statsCard: {
    marginHorizontal: SPACING.lg,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  statsTitle: { fontSize: 14, fontWeight: '600', marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '700' },
  statLabel: { fontSize: 11, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: SPACING.lg,
    marginBottom: 12,
  },
  modeButton: {
    marginHorizontal: SPACING.lg,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modeButtonContent: { flexDirection: 'row', alignItems: 'center' },
  modeButtonText: { marginLeft: 12 },
  modeButtonTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  modeButtonSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  aiButton: {
    marginHorizontal: SPACING.lg,
    padding: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    marginBottom: 8,
  },
  aiButtonContent: { flexDirection: 'row', alignItems: 'center' },
  difficultyBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  difficultyText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  aiButtonTitle: { fontSize: 15, fontWeight: '500', marginLeft: 12 },
  rankingPreview: {
    paddingTop: 12,
  },
  rankingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: 12,
  },
  seeAllText: { fontSize: 14, fontWeight: '600' },
  rankingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  rankPosition: { fontSize: 16, fontWeight: '700', width: 36 },
  rankUsername: { flex: 1, fontSize: 14, fontWeight: '500', marginLeft: 10 },
  rankPoints: { fontSize: 14, fontWeight: '600' },
  emptyRanking: { textAlign: 'center', paddingVertical: 20, fontSize: 14 },
  loader: { paddingVertical: 20 },
  bottomSpacer: { height: 40 },
});

export default GameScreen;
