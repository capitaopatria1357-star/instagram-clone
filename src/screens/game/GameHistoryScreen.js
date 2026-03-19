// Tela de Histórico de Partidas - lista de partidas anteriores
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
import { fetchMatchHistory } from '../../store/slices/gameSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatTimeAgo } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const GameHistoryScreen = () => {
  const dispatch = useDispatch();
  const { matchHistory, isLoading } = useSelector((state) => state.game);
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  useEffect(() => {
    if (user?.uid) {
      dispatch(fetchMatchHistory(user.uid));
    }
  }, [dispatch, user?.uid]);

  const renderMatch = ({ item }) => {
    const isWinner = item.winner === user?.uid;
    const isDraw = item.winner === 'draw';
    const opponentName = item.hostId === user?.uid ? item.guestName : item.hostName;

    return (
      <View style={[styles.matchItem, { borderBottomColor: colors.border }]}>
        <View style={[
          styles.resultBadge,
          {
            backgroundColor: isDraw
              ? colors.textSecondary + '20'
              : isWinner
                ? colors.success + '20'
                : colors.error + '20',
          },
        ]}>
          <Ionicons
            name={isDraw ? 'remove-circle' : isWinner ? 'trophy' : 'close-circle'}
            size={20}
            color={isDraw ? colors.textSecondary : isWinner ? colors.success : colors.error}
          />
        </View>
        <View style={styles.matchInfo}>
          <Text style={[styles.matchResult, {
            color: isDraw ? colors.textSecondary : isWinner ? colors.success : colors.error,
          }]}>
            {isDraw ? 'Empate' : isWinner ? 'Vitória' : 'Derrota'}
          </Text>
          <Text style={[styles.matchOpponent, { color: colors.text }]}>
            vs {opponentName || 'Oponente'}
          </Text>
          <Text style={[styles.matchTime, { color: colors.textSecondary }]}>
            {formatTimeAgo(item.createdAt)}
          </Text>
        </View>
        <Text style={[styles.matchPoints, {
          color: isDraw ? colors.textSecondary : isWinner ? colors.success : colors.error,
        }]}>
          {isDraw ? '+3' : isWinner ? '+10' : '-5'} pts
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={matchHistory}
        renderItem={renderMatch}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => user?.uid && dispatch(fetchMatchHistory(user.uid))}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="game-controller-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhuma partida ainda.{'\n'}Comece a jogar!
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
  matchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  resultBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  matchInfo: { flex: 1, marginLeft: 12 },
  matchResult: { fontSize: 14, fontWeight: '700' },
  matchOpponent: { fontSize: 13, marginTop: 2 },
  matchTime: { fontSize: 11, marginTop: 2 },
  matchPoints: { fontSize: 15, fontWeight: '700' },
  emptyContainer: { alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 14, textAlign: 'center', marginTop: 16, lineHeight: 20 },
  loader: { paddingTop: 50 },
});

export default GameHistoryScreen;
