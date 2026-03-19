// Tela de Comentários - exibe e permite adicionar comentários em um post
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { addComment, setComments } from '../../store/slices/feedSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { formatTimeAgo } from '../../utils/helpers';
import Avatar from '../../components/common/Avatar';

const CommentsScreen = ({ route }) => {
  const { postId } = route.params;
  const [commentText, setCommentText] = useState('');
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { currentComments, isLoadingComments } = useSelector((state) => state.feed);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];
  const inputRef = useRef(null);

  useEffect(() => {
    // Ouvir comentários em tempo real
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const comments = [];
      snapshot.forEach((doc) => {
        comments.push({ id: doc.id, ...doc.data() });
      });
      dispatch(setComments(comments));
    });

    return () => unsubscribe();
  }, [postId, dispatch]);

  const handleSendComment = async () => {
    if (!commentText.trim()) return;

    dispatch(addComment({
      postId,
      userId: user.uid,
      username: user.username || user.displayName,
      userPhoto: user.photoURL,
      text: commentText.trim(),
    }));

    setCommentText('');
  };

  const renderComment = ({ item }) => (
    <View style={styles.commentItem}>
      <Avatar uri={item.userPhoto} size="sm" name={item.username} />
      <View style={styles.commentContent}>
        <Text style={[styles.commentText, { color: colors.text }]}>
          <Text style={styles.commentUsername}>{item.username}</Text>{' '}
          {item.text}
        </Text>
        <View style={styles.commentMeta}>
          <Text style={[styles.commentTime, { color: colors.textSecondary }]}>
            {formatTimeAgo(item.createdAt)}
          </Text>
          {item.likes?.length > 0 && (
            <Text style={[styles.commentLikes, { color: colors.textSecondary }]}>
              {item.likes.length} curtida{item.likes.length !== 1 ? 's' : ''}
            </Text>
          )}
          <TouchableOpacity>
            <Text style={[styles.replyButton, { color: colors.textSecondary }]}>
              Responder
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity style={styles.likeCommentButton}>
        <Ionicons name="heart-outline" size={14} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        data={currentComments}
        renderItem={renderComment}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.commentsList}
        ListEmptyComponent={
          !isLoadingComments ? (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhum comentário ainda. Seja o primeiro!
              </Text>
            </View>
          ) : (
            <ActivityIndicator style={styles.loader} color={colors.text} />
          )
        }
      />

      {/* Campo de entrada de comentário */}
      <View style={[styles.inputContainer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <Avatar uri={user?.photoURL} size="xs" name={user?.username} />
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.text }]}
          placeholder="Adicione um comentário..."
          placeholderTextColor={colors.textSecondary}
          value={commentText}
          onChangeText={setCommentText}
          multiline
          maxLength={2200}
        />
        {commentText.trim().length > 0 && (
          <TouchableOpacity onPress={handleSendComment}>
            <Text style={[styles.sendButton, { color: colors.primary }]}>Publicar</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  commentsList: {
    paddingVertical: 8,
  },
  commentItem: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    alignItems: 'flex-start',
  },
  commentContent: {
    flex: 1,
    marginLeft: 12,
  },
  commentText: {
    fontSize: 13,
    lineHeight: 18,
  },
  commentUsername: {
    fontWeight: '600',
  },
  commentMeta: {
    flexDirection: 'row',
    marginTop: 4,
  },
  commentTime: {
    fontSize: 11,
    marginRight: 12,
  },
  commentLikes: {
    fontSize: 11,
    fontWeight: '600',
    marginRight: 12,
  },
  replyButton: {
    fontSize: 11,
    fontWeight: '600',
  },
  likeCommentButton: {
    paddingLeft: 8,
    paddingTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    borderTopWidth: 0.5,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    maxHeight: 80,
    paddingVertical: 4,
  },
  sendButton: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 14,
  },
  loader: {
    paddingTop: 50,
  },
});

export default CommentsScreen;
