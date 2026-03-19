// Tela de Visualização de Stories - swipe entre stories com barra de progresso
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  TextInput,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { markStoryViewed } from '../../store/slices/storiesSlice';
import Avatar from '../../components/common/Avatar';
import { formatTimeAgo, SCREEN_WIDTH, SCREEN_HEIGHT } from '../../utils/helpers';

const STORY_DURATION = 5000; // 5 segundos por story

const StoryViewerScreen = ({ route, navigation }) => {
  const { userIndex = 0 } = route.params || {};
  const dispatch = useDispatch();
  const { userStories } = useSelector((state) => state.stories);
  const { user } = useSelector((state) => state.auth);

  const [currentUserIdx, setCurrentUserIdx] = useState(userIndex);
  const [currentStoryIdx, setCurrentStoryIdx] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const currentUser = userStories[currentUserIdx];
  const currentStory = currentUser?.stories?.[currentStoryIdx];

  // Iniciar timer do story
  const startTimer = useCallback(() => {
    progressAnim.setValue(0);
    const animation = Animated.timing(progressAnim, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    });

    animation.start(({ finished }) => {
      if (finished) {
        goToNextStory();
      }
    });

    return () => animation.stop();
  }, [currentStoryIdx, currentUserIdx]);

  useEffect(() => {
    if (currentStory && !isPaused) {
      const cleanup = startTimer();
      dispatch(markStoryViewed(currentStory.id));
      return cleanup;
    }
  }, [currentStoryIdx, currentUserIdx, isPaused, currentStory]);

  const goToNextStory = () => {
    if (!currentUser) return;

    if (currentStoryIdx < currentUser.stories.length - 1) {
      setCurrentStoryIdx(currentStoryIdx + 1);
    } else if (currentUserIdx < userStories.length - 1) {
      setCurrentUserIdx(currentUserIdx + 1);
      setCurrentStoryIdx(0);
    } else {
      navigation.goBack();
    }
  };

  const goToPrevStory = () => {
    if (currentStoryIdx > 0) {
      setCurrentStoryIdx(currentStoryIdx - 1);
    } else if (currentUserIdx > 0) {
      setCurrentUserIdx(currentUserIdx - 1);
      const prevUser = userStories[currentUserIdx - 1];
      setCurrentStoryIdx(prevUser.stories.length - 1);
    }
  };

  const handlePress = (evt) => {
    const x = evt.nativeEvent.locationX;
    if (x < SCREEN_WIDTH / 3) {
      goToPrevStory();
    } else {
      goToNextStory();
    }
  };

  if (!currentUser || !currentStory) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Story não encontrado</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Imagem do story */}
      <TouchableOpacity
        activeOpacity={1}
        style={styles.storyContainer}
        onPress={handlePress}
        onLongPress={() => setIsPaused(true)}
        onPressOut={() => setIsPaused(false)}
      >
        <Image
          source={{ uri: currentStory.mediaUrl }}
          style={styles.storyImage}
          resizeMode="cover"
        />

        {/* Texto sobreposto */}
        {currentStory.text ? (
          <View style={styles.textOverlay}>
            <Text style={styles.storyText}>{currentStory.text}</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      {/* Barras de progresso */}
      <View style={styles.progressContainer}>
        {currentUser.stories.map((_, idx) => (
          <View key={idx} style={styles.progressBarBg}>
            <Animated.View
              style={[
                styles.progressBarFill,
                {
                  width:
                    idx < currentStoryIdx
                      ? '100%'
                      : idx === currentStoryIdx
                      ? progressAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0%', '100%'],
                        })
                      : '0%',
                },
              ]}
            />
          </View>
        ))}
      </View>

      {/* Cabeçalho do story */}
      <View style={styles.storyHeader}>
        <View style={styles.storyHeaderLeft}>
          <Avatar uri={currentUser.userPhoto} size={32} name={currentUser.username} />
          <Text style={styles.storyHeaderUsername}>{currentUser.username}</Text>
          <Text style={styles.storyHeaderTime}>
            {formatTimeAgo(currentStory.createdAt)}
          </Text>
        </View>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Campo de resposta */}
      <View style={styles.replyContainer}>
        <TextInput
          style={styles.replyInput}
          placeholder={`Responder a ${currentUser.username}...`}
          placeholderTextColor="rgba(255,255,255,0.6)"
          value={replyText}
          onChangeText={setReplyText}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
        />
        {replyText.trim() ? (
          <TouchableOpacity
            style={styles.sendReply}
            onPress={() => {
              setReplyText('');
              setIsPaused(false);
            }}
          >
            <Text style={styles.sendReplyText}>Enviar</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.replyIcons}>
            <TouchableOpacity style={styles.replyIcon}>
              <Ionicons name="heart-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.replyIcon}>
              <Feather name="send" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

// Importar Feather para os ícones
import { Feather } from '@expo/vector-icons';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  storyContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  storyImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  textOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  storyText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: Platform.OS === 'ios' ? 50 : 10,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  progressBarBg: {
    flex: 1,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
  },
  storyHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    zIndex: 10,
  },
  storyHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storyHeaderUsername: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 8,
  },
  storyHeaderTime: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginLeft: 8,
  },
  replyContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 30 : 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    zIndex: 10,
  },
  replyInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 14,
  },
  sendReply: {
    marginLeft: 8,
  },
  sendReplyText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  replyIcons: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  replyIcon: {
    marginLeft: 12,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 100,
  },
});

export default StoryViewerScreen;
