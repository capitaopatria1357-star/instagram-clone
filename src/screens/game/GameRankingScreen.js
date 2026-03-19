// Tela de Ranking Global - top 100 jogadores
import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { fetchLeaderboard } from '../../store/slices/gameSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatNumber } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const GameRankingScreen = () => {
  const dispatch = useDispatch();
  const { leaderboard, isLoading } = useSelector((state) => state.game);
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  useEffect(() => {
    dispatch(fetchLeaderboard());
  }, [dispatch]);

  const getMedalColor = (index) => {
    if (index === 0) return '#FFD700';
    if (index === 1) return '#C0C0C0';
    if (index === 2) return '#CD7F32';
    return colors.textSecondary;
  };

  const renderPlayer = ({ item, index }) => {
    const isMe = item.userId === user?.uid;

    return (
      <View
        style={[
          styles.playerItem,
          { borderBottomColor: colors.border },
          isMe && { backgroundColor: colors.primary + '10' },
        ]}
      >
        <View style={styles.rankContainer}>
          {index < 3 ? (
            <Ionicons name="trophy" size={20} color={getMedalColor(index)} />
          ) : (
            <Text style={[styles.rankNumber, { color: colors.textSecondary }]}>
              {index + 1}
            </Text>
          )}
        </View>
        <Avatar uri={item.userPhoto} size="md" name={item.username} />
        <View style={styles.playerInfo}>
          <Text style={[styles.playerName, { color: colors.text }]}>
            {item.username}
            {isMe ? ' (Você)' : ''}
          </Text>
          <Text style={[styles.playerStats, { color: colors.textSecondary }]}>
            {item.wins || 0}V · {item.losses || 0}D · {item.draws || 0}E · {item.gamesPlayed || 0} jogos
          </Text>
        </View>
        <Text style={[styles.playerPoints, { color: colors.primary }]}>
          {formatNumber(item.points || 0)} pts
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabeçalho com sistema de pontuação */}
      <View style={[styles.pointsInfo, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.pointsTitle, { color: colors.text }]}>Sistema de Pontuação</Text>
        <View style={styles.pointsRow}>
          <View style={styles.pointItem}>
            <Ionicons name="trophy" size={16} color={colors.success} />
            <Text style={[styles.pointText, { color: colors.text }]}>Vitória: +10</Text>
          </View>
          <View style={styles.pointItem}>
            <Ionicons name="close-circle" size={16} color={colors.error} />
            <Text style={[styles.pointText, { color: colors.text }]}>Derrota: -5</Text>
          </View>
          <View style={styles.pointItem}>
            <Ionicons name="remove-circle" size={16} color={colors.textSecondary} />
            <Text style={[styles.pointText, { color: colors.text }]}>Empate: +3</Text>
          </View>
        </View>
      </View>

      {/* Lista de ranking */}
      <FlatList
        data={leaderboard}
        renderItem={renderPlayer}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => dispatch(fetchLeaderboard())}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="trophy-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhum jogador no ranking ainda.{'\n'}Jogue para aparecer aqui!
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
  pointsInfo: {
    margin: SPACING.lg,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  pointsTitle: { fontSize: 13, fontWeight: '600', marginBottom: 8, textAlign: 'center' },
  pointsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  pointItem: { flexDirection: 'row', alignItems: 'center' },
  pointText: { fontSize: 12, marginLeft: 4 },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  rankContainer: { width: 36, alignItems: 'center' },
  rankNumber: { fontSize: 14, fontWeight: '700' },
  playerInfo: { flex: 1, marginLeft: 10 },
  playerName: { fontSize: 14, fontWeight: '600' },
  playerStats: { fontSize: 11, marginTop: 2 },
  playerPoints: { fontSize: 15, fontWeight: '700' },
  emptyContainer: { alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 14, textAlign: 'center', marginTop: 16, lineHeight: 20 },
  loader: { paddingTop: 50 },
});

export default GameRankingScreen;
