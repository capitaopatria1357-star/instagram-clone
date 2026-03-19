// Componente de Avatar reutilizável
import React from 'react';
import { View, Image, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SIZES } from '../../constants/theme';
import { getInitials } from '../../utils/helpers';

const Avatar = ({
  uri,
  size = 'md',
  showStoryRing = false,
  hasUnseenStory = false,
  onPress,
  name,
  showOnline = false,
  isOnline = false,
  style,
}) => {
  const avatarSize = typeof size === 'number' ? size : SIZES.avatar[size] || SIZES.avatar.md;
  const ringSize = avatarSize + (SIZES.storyRing * 2) + 4;

  const renderAvatar = () => (
    <View style={[styles.avatarContainer, { width: avatarSize, height: avatarSize }, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: '#DBDBDB' },
          ]}
        >
          <Text style={[styles.initials, { fontSize: avatarSize * 0.35 }]}>
            {getInitials(name)}
          </Text>
        </View>
      )}
      {showOnline && isOnline && (
        <View style={[styles.onlineDot, {
          width: avatarSize * 0.28,
          height: avatarSize * 0.28,
          borderRadius: avatarSize * 0.14,
          borderWidth: avatarSize * 0.05,
        }]} />
      )}
    </View>
  );

  const renderWithStoryRing = () => (
    <LinearGradient
      colors={hasUnseenStory ? COLORS.light.storyGradient : ['#DBDBDB', '#DBDBDB']}
      style={[styles.storyRing, { width: ringSize, height: ringSize, borderRadius: ringSize / 2 }]}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
    >
      <View style={[styles.storyRingInner, {
        width: ringSize - 4,
        height: ringSize - 4,
        borderRadius: (ringSize - 4) / 2,
      }]}>
        {renderAvatar()}
      </View>
    </LinearGradient>
  );

  const content = showStoryRing ? renderWithStoryRing() : renderAvatar();

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    resizeMode: 'cover',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  storyRing: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.storyRing,
  },
  storyRingInner: {
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#58C322',
    borderColor: '#FFFFFF',
  },
});

export default Avatar;
