import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { logoutUser } from '../services/firebase';
import { useTheme } from '../utils/ThemeContext';

const SettingsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const s = makeStyles(theme);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);

  const openSettings = (screen) => navigation.getParent()?.navigate(screen);
  const confirmLogout = () => setLogoutDialogVisible(true);

  const performLogout = async () => {
    setLogoutDialogVisible(false);
    try {
      await logoutUser();
      navigation.getParent()?.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Auth' }] }));
    } catch (_) {
      Alert.alert('Sign out failed', 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Settings</Text>
        <Text style={s.headerSubtitle}>Manage your account and preferences</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.sectionTitle}>Account & Preferences</Text>
        <SettingOption icon="person-outline" title="Profile" subtitle="Personal details and password" onPress={() => openSettings('ProfileSettings')} styles={s} />
        <SettingOption icon="color-palette-outline" title="Appearance" subtitle="Theme and display preferences" onPress={() => openSettings('AppearanceSettings')} styles={s} />
        <TouchableOpacity style={s.logoutButton} onPress={confirmLogout} accessibilityRole="button">
          <Ionicons name="log-out-outline" size={20} color="#FFF" />
          <Text style={s.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
      <Modal transparent visible={logoutDialogVisible} animationType="fade" onRequestClose={() => setLogoutDialogVisible(false)}>
        <View style={s.modalOverlay}>
          <View style={s.dialog}>
            <View style={s.dialogIcon}><Ionicons name="log-out-outline" size={25} color="#E17055" /></View>
            <Text style={s.dialogTitle}>Sign out?</Text>
            <Text style={s.dialogMessage}>Are you sure you want to sign out of your account?</Text>
            <View style={s.dialogActions}>
              <TouchableOpacity style={s.cancelButton} onPress={() => setLogoutDialogVisible(false)} accessibilityRole="button">
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmButton} onPress={performLogout} accessibilityRole="button">
                <Text style={s.confirmText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const SettingOption = ({ icon, title, subtitle, onPress, styles }) => (
  <TouchableOpacity style={styles.option} onPress={onPress} accessibilityRole="button">
    <View style={styles.optionIcon}><Ionicons name={icon} size={22} color={styles.accentColor} /></View>
    <View style={styles.optionCopy}><Text style={styles.optionTitle}>{title}</Text><Text style={styles.optionSubtitle}>{subtitle}</Text></View>
    <Ionicons name="chevron-forward" size={20} color={styles.chevronColor} />
  </TouchableOpacity>
);

const makeStyles = (theme) => {
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.backgroundColor },
    header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20, backgroundColor: theme.cardBackground, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
    headerTitle: { fontSize: 22, fontWeight: '800', color: theme.textPrimary },
    headerSubtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 4 },
    content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 36 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.textPrimary, marginBottom: 12 },
    option: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.cardBackground, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: theme.border, marginBottom: 12 },
    optionIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: theme.backgroundColor, alignItems: 'center', justifyContent: 'center' },
    optionCopy: { flex: 1, marginLeft: 12 },
    optionTitle: { fontSize: 15, fontWeight: '700', color: theme.textPrimary },
    optionSubtitle: { fontSize: 12, color: theme.textSecondary, marginTop: 3 },
    logoutButton: { flexDirection: 'row', backgroundColor: '#E17055', borderRadius: 12, height: 50, justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 16 },
    logoutText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.48)', justifyContent: 'center', alignItems: 'center', padding: 24 },
    dialog: { width: '100%', maxWidth: 380, backgroundColor: theme.cardBackground, borderRadius: 20, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: theme.borderLight },
    dialogIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#E170551A', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    dialogTitle: { color: theme.textPrimary, fontSize: 20, fontWeight: '800' },
    dialogMessage: { color: theme.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
    dialogActions: { flexDirection: 'row', width: '100%', gap: 10, marginTop: 24 },
    cancelButton: { flex: 1, height: 46, borderRadius: 12, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    cancelText: { color: theme.textPrimary, fontSize: 15, fontWeight: '700' },
    confirmButton: { flex: 1, height: 46, borderRadius: 12, backgroundColor: '#E17055', alignItems: 'center', justifyContent: 'center' },
    confirmText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  });
  return { ...styles, accentColor: theme.accent, chevronColor: theme.textMuted };
};

export default SettingsScreen;
