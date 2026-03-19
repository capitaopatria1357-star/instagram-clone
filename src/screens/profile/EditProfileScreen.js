// Tela de Editar Perfil - editar foto, nome, bio, etc.
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSelector, useDispatch } from 'react-redux';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase/config';
import { updateUserProfile } from '../../store/slices/authSlice';
import { COLORS, SPACING } from '../../constants/theme';
import Avatar from '../../components/common/Avatar';

const EditProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme];

  const [fullName, setFullName] = useState(user?.fullName || user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleChangePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setIsUploading(true);
      try {
        const response = await fetch(result.assets[0].uri);
        const blob = await response.blob();
        const filename = `avatars/${user.uid}/${Date.now()}.jpg`;
        const storageRef = ref(storage, filename);

        const uploadTask = uploadBytesResumable(storageRef, blob);
        uploadTask.on('state_changed', null, null, async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setPhotoURL(downloadURL);
          setIsUploading(false);
        });
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível enviar a foto.');
        setIsUploading(false);
      }
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await dispatch(updateUserProfile({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        bio: bio.trim(),
        website: website.trim(),
        phone: phone.trim(),
        gender,
        photoURL,
        displayName: fullName.trim(),
      })).unwrap();
      navigation.goBack();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar as alterações.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Foto de perfil */}
      <View style={styles.photoSection}>
        <Avatar uri={photoURL} size="xl" name={fullName || username} />
        <TouchableOpacity onPress={handleChangePhoto} disabled={isUploading}>
          {isUploading ? (
            <ActivityIndicator style={styles.changePhotoButton} color={colors.primary} />
          ) : (
            <Text style={[styles.changePhotoText, { color: colors.primary }]}>
              Alterar foto do perfil
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Campos de edição */}
      <View style={styles.form}>
        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Nome</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Nome"
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Nome de usuário</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={username}
            onChangeText={(text) => setUsername(text.toLowerCase())}
            placeholder="Nome de usuário"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="none"
          />
        </View>

        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Bio</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={bio}
            onChangeText={setBio}
            placeholder="Bio"
            placeholderTextColor={colors.textTertiary}
            multiline
            maxLength={150}
          />
        </View>

        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Site</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={website}
            onChangeText={setWebsite}
            placeholder="Site"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>

        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Telefone</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={phone}
            onChangeText={setPhone}
            placeholder="Telefone"
            placeholderTextColor={colors.textTertiary}
            keyboardType="phone-pad"
          />
        </View>

        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Gênero</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={gender}
            onChangeText={setGender}
            placeholder="Gênero"
            placeholderTextColor={colors.textTertiary}
          />
        </View>
      </View>

      {/* Botão Salvar */}
      <TouchableOpacity
        style={[styles.saveButton, { backgroundColor: colors.primary }]}
        onPress={handleSave}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveButtonText}>Salvar</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  photoSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  changePhotoButton: {
    marginTop: 12,
  },
  changePhotoText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
  },
  form: {
    paddingHorizontal: SPACING.lg,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  fieldLabel: {
    width: 110,
    fontSize: 14,
  },
  fieldInput: {
    flex: 1,
    fontSize: 14,
  },
  saveButton: {
    margin: SPACING.lg,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default EditProfileScreen;
