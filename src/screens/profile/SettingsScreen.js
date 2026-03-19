// Tela de Configurações - tema, logout, etc.
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { toggleTheme, setAutoTheme } from '../../store/slices/uiSlice';
import { COLORS, SPACING } from '../../constants/theme';

const SettingsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const isAutoTheme = useSelector((state) => state.ui.isAutoTheme);
  const colors = COLORS[theme];

  const handleLogout = () => {
    Alert.alert('Sair', 'Deseja realmente sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => dispatch(logout()) },
    ]);
  };

  const renderMenuItem = (icon, label, onPress, showArrow = true) => (
    <TouchableOpacity
      style={[styles.menuItem, { borderBottomColor: colors.border }]}
      onPress={onPress}
    >
      <View style={styles.menuItemLeft}>
        <Ionicons name={icon} size={24} color={colors.icon} />
        <Text style={[styles.menuItemText, { color: colors.text }]}>{label}</Text>
      </View>
      {showArrow && <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Aparência</Text>

      <View style={[styles.menuItem, { borderBottomColor: colors.border }]}>
        <View style={styles.menuItemLeft}>
          <Ionicons name={theme === 'dark' ? 'moon' : 'sunny'} size={24} color={colors.icon} />
          <Text style={[styles.menuItemText, { color: colors.text }]}>Modo escuro</Text>
        </View>
        <Switch
          value={theme === 'dark'}
          onValueChange={() => dispatch(toggleTheme())}
          trackColor={{ false: '#DBDBDB', true: '#0095F6' }}
          thumbColor="#FFFFFF"
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Conta</Text>

      {renderMenuItem('person-outline', 'Editar perfil', () => navigation.navigate('EditProfile'))}
      {renderMenuItem('lock-closed-outline', 'Privacidade', () => {})}
      {renderMenuItem('shield-outline', 'Segurança', () => {})}
      {renderMenuItem('notifications-outline', 'Notificações', () => {})}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Suporte</Text>

      {renderMenuItem('help-circle-outline', 'Ajuda', () => {})}
      {renderMenuItem('information-circle-outline', 'Sobre', () => {})}

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sair</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton}>
        <Text style={[styles.logoutText, { color: colors.error }]}>
          Excluir conta
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: SPACING.lg,
    paddingTop: 20,
    paddingBottom: 8,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  menuItemLeft: { flexDirection: 'row', alignItems: 'center' },
  menuItemText: { fontSize: 16, marginLeft: 14 },
  logoutButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 16,
  },
  logoutText: { fontSize: 16, color: '#0095F6' },
});

export default SettingsScreen;
