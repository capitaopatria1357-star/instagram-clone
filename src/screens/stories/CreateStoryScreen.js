// Tela de Criação de Story - capturar ou selecionar mídia para story
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSelector, useDispatch } from 'react-redux';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase/config';
import { createStory } from '../../store/slices/storiesSlice';
import { COLORS } from '../../constants/theme';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../../utils/helpers';

const CreateStoryScreen = ({ navigation }) => {
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [text, setText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      aspect: [9, 16],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedMedia(result.assets[0]);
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
      aspect: [9, 16],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedMedia(result.assets[0]);
    }
  };

  const uploadMedia = async (uri) => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const filename = `stories/${user.uid}/${Date.now()}.jpg`;
    const storageRef = ref(storage, filename);

    return new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, blob);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => reject(error),
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        }
      );
    });
  };

  const handlePublish = async () => {
    if (!selectedMedia && !text.trim()) {
      Alert.alert('Erro', 'Selecione uma mídia ou adicione texto.');
      return;
    }

    setIsUploading(true);
    try {
      let mediaUrl = '';
      if (selectedMedia) {
        mediaUrl = await uploadMedia(selectedMedia.uri);
      }

      await dispatch(createStory({
        userId: user.uid,
        username: user.username || user.displayName,
        userPhoto: user.photoURL || '',
        mediaUrl,
        mediaType: selectedMedia?.type === 'video' ? 'video' : 'image',
        text: text.trim(),
      })).unwrap();

      navigation.goBack();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível publicar o story.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {selectedMedia ? (
        <View style={styles.previewContainer}>
          <Image
            source={{ uri: selectedMedia.uri }}
            style={styles.preview}
            resizeMode="cover"
          />
          <View style={styles.textInputOverlay}>
            <TextInput
              style={styles.textInput}
              placeholder="Adicionar texto..."
              placeholderTextColor="rgba(255,255,255,0.7)"
              value={text}
              onChangeText={setText}
              multiline
              textAlign="center"
            />
          </View>

          <View style={styles.previewActions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setSelectedMedia(null)}
            >
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.publishButton, { backgroundColor: colors.primary }]}
              onPress={handlePublish}
              disabled={isUploading}
            >
              {isUploading ? (
                <View style={styles.uploadingContainer}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.uploadingText}>
                    {Math.round(uploadProgress)}%
                  </Text>
                </View>
              ) : (
                <Text style={styles.publishText}>Publicar Story</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.optionsContainer}>
          <Text style={[styles.title, { color: colors.text }]}>Criar Story</Text>

          <TouchableOpacity
            style={[styles.optionButton, { backgroundColor: colors.primary }]}
            onPress={takePhoto}
          >
            <Ionicons name="camera" size={32} color="#FFFFFF" />
            <Text style={styles.optionText}>Tirar Foto</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionButton, { backgroundColor: '#8134AF' }]}
            onPress={pickImage}
          >
            <Ionicons name="images" size={32} color="#FFFFFF" />
            <Text style={styles.optionText}>Galeria</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionButton, { backgroundColor: '#DD2A7B' }]}
            onPress={() => {
              if (text.trim()) {
                handlePublish();
              } else {
                Alert.alert('Texto', 'Digite um texto para criar um story sem mídia.');
              }
            }}
          >
            <Ionicons name="text" size={32} color="#FFFFFF" />
            <Text style={styles.optionText}>Apenas Texto</Text>
          </TouchableOpacity>

          <TextInput
            style={[styles.textOnlyInput, { borderColor: colors.border, color: colors.text }]}
            placeholder="Digite o texto do story..."
            placeholderTextColor={colors.textSecondary}
            value={text}
            onChangeText={setText}
            multiline
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  preview: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 100,
  },
  textInputOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  textInput: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
    width: '100%',
  },
  previewActions: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  cancelButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  publishButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 22,
  },
  publishText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadingText: {
    color: '#FFFFFF',
    marginLeft: 8,
    fontWeight: '600',
  },
  optionsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 32,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  optionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  textOnlyInput: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 80,
    marginTop: 16,
    textAlignVertical: 'top',
  },
});

export default CreateStoryScreen;
