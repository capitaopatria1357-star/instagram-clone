// Tela de Criação de Post - capturar ou selecionar mídia, legendas, localização, tags
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSelector, useDispatch } from 'react-redux';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase/config';
import { createPost } from '../../store/slices/feedSlice';
import { createReel } from '../../store/slices/reelsSlice';
import { COLORS, SPACING } from '../../constants/theme';
import { SCREEN_WIDTH } from '../../utils/helpers';

const CreatePostScreen = ({ route, navigation }) => {
  const postType = route.params?.type || 'post'; // 'post' ou 'reel'
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  const pickMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: postType === 'post',
      allowsEditing: postType === 'reel',
      aspect: postType === 'reel' ? [9, 16] : [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      setSelectedMedia(result.assets);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à câmera.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: postType === 'reel' ? [9, 16] : [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      setSelectedMedia(result.assets);
    }
  };

  const uploadMedia = async (uri, index) => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const ext = uri.split('.').pop() || 'jpg';
    const folder = postType === 'reel' ? 'reels' : 'posts';
    const filename = `${folder}/${user.uid}/${Date.now()}_${index}.${ext}`;
    const storageRef = ref(storage, filename);

    return new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, blob);
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(Math.round(progress));
        },
        reject,
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        }
      );
    });
  };

  const handlePublish = async () => {
    if (selectedMedia.length === 0) {
      Alert.alert('Erro', 'Selecione pelo menos uma mídia.');
      return;
    }

    setIsUploading(true);
    try {
      // Upload de todas as mídias
      const mediaUrls = [];
      for (let i = 0; i < selectedMedia.length; i++) {
        const url = await uploadMedia(selectedMedia[i].uri, i);
        mediaUrls.push(url);
      }

      const parsedTags = tags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      if (postType === 'reel') {
        await dispatch(createReel({
          userId: user.uid,
          username: user.username || user.displayName,
          userPhoto: user.photoURL || '',
          mediaUrl: mediaUrls[0],
          thumbnailUrl: mediaUrls[0],
          caption: caption.trim(),
          audioName: '',
          tags: parsedTags,
        })).unwrap();
      } else {
        await dispatch(createPost({
          userId: user.uid,
          username: user.username || user.displayName,
          userPhoto: user.photoURL || '',
          mediaUrls,
          mediaUrl: mediaUrls[0],
          mediaType: selectedMedia[0]?.type === 'video' ? 'video' : 'image',
          caption: caption.trim(),
          location: location.trim(),
          tags: parsedTags,
          isPrivate,
          isCarousel: mediaUrls.length > 1,
        })).unwrap();
      }

      navigation.goBack();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível publicar. Tente novamente.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Área de seleção de mídia */}
      {selectedMedia.length === 0 ? (
        <View style={styles.mediaSelector}>
          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: colors.primary }]}
            onPress={pickMedia}
          >
            <Ionicons name="images" size={32} color="#FFFFFF" />
            <Text style={styles.selectButtonText}>Galeria</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: '#DD2A7B' }]}
            onPress={takePhoto}
          >
            <Ionicons name="camera" size={32} color="#FFFFFF" />
            <Text style={styles.selectButtonText}>Câmera</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          {/* Preview das mídias selecionadas */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaPreview}>
            {selectedMedia.map((media, index) => (
              <View key={index} style={styles.mediaPreviewItem}>
                <Image source={{ uri: media.uri }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removeMediaButton}
                  onPress={() => {
                    setSelectedMedia(selectedMedia.filter((_, i) => i !== index));
                  }}
                >
                  <Ionicons name="close-circle" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity
              style={[styles.addMoreButton, { borderColor: colors.border }]}
              onPress={pickMedia}
            >
              <Ionicons name="add" size={32} color={colors.textSecondary} />
            </TouchableOpacity>
          </ScrollView>

          {/* Campos de informação */}
          <View style={styles.form}>
            <TextInput
              style={[styles.captionInput, { color: colors.text, borderBottomColor: colors.border }]}
              placeholder="Escreva uma legenda..."
              placeholderTextColor={colors.textSecondary}
              value={caption}
              onChangeText={setCaption}
              multiline
              maxLength={2200}
            />

            <TouchableOpacity style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
              <Ionicons name="location-outline" size={22} color={colors.icon} />
              <TextInput
                style={[styles.fieldInput, { color: colors.text }]}
                placeholder="Adicionar localização"
                placeholderTextColor={colors.textSecondary}
                value={location}
                onChangeText={setLocation}
              />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
              <Ionicons name="person-outline" size={22} color={colors.icon} />
              <TextInput
                style={[styles.fieldInput, { color: colors.text }]}
                placeholder="Marcar pessoas (separar por vírgula)"
                placeholderTextColor={colors.textSecondary}
                value={tags}
                onChangeText={setTags}
              />
            </TouchableOpacity>

            <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
              <Ionicons name={isPrivate ? 'lock-closed' : 'globe-outline'} size={22} color={colors.icon} />
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {isPrivate ? 'Privado' : 'Público'}
              </Text>
              <TouchableOpacity
                style={styles.privacyToggle}
                onPress={() => setIsPrivate(!isPrivate)}
              >
                <Text style={[styles.privacyToggleText, { color: colors.primary }]}>
                  Alterar
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Botão publicar */}
          <TouchableOpacity
            style={[styles.publishButton, { backgroundColor: colors.primary }]}
            onPress={handlePublish}
            disabled={isUploading}
          >
            {isUploading ? (
              <View style={styles.uploadingRow}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.publishButtonText}> Enviando {uploadProgress}%</Text>
              </View>
            ) : (
              <Text style={styles.publishButtonText}>
                {postType === 'reel' ? 'Publicar Reel' : 'Compartilhar'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  mediaSelector: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 32,
    gap: 16,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 20,
    borderRadius: 12,
  },
  selectButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  mediaPreview: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  mediaPreviewItem: {
    marginRight: 8,
    position: 'relative',
  },
  previewImage: {
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_WIDTH * 0.6,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  removeMediaButton: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  addMoreButton: {
    width: 80,
    height: SCREEN_WIDTH * 0.6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: {
    paddingHorizontal: SPACING.lg,
  },
  captionInput: {
    fontSize: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  fieldInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
  },
  fieldLabel: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
  },
  privacyToggle: {
    padding: 4,
  },
  privacyToggleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  publishButton: {
    margin: SPACING.lg,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  publishButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default CreatePostScreen;
