import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions, useFocusEffect } from '@react-navigation/native';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, logoutUser } from '../services/firebase';
import { useTheme } from '../utils/ThemeContext';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'History', 'Art'];

const SettingsScreen = ({ navigation }) => {
  const { isDarkMode, theme, toggleTheme } = useTheme();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [favoriteSubject, setFavoriteSubject] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);
  const user = auth.currentUser;
  const s = makeStyles(theme);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (user) {
      Promise.all([
        AsyncStorage.getItem(`@profile_name_${user.uid}`),
        AsyncStorage.getItem(`@profile_username_${user.uid}`),
        AsyncStorage.getItem(`@profile_subject_${user.uid}`),
      ]).then(([savedName, savedUsername, savedSubject]) => {
        if (!active) return;
        setName(savedName || '');
        setUsername(savedUsername || '');
        setFavoriteSubject(savedSubject || '');
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [user?.uid]));

  const handleSaveProfile = async () => {
    if (!user) return;
    if (newPassword && !currentPassword) {
      Alert.alert('Current password required', 'Enter your current password to change it.');
      return;
    }
    setSaving(true);
    try {
      await Promise.all([
        AsyncStorage.setItem(`@profile_name_${user.uid}`, name.trim()),
        AsyncStorage.setItem(`@profile_username_${user.uid}`, username.trim()),
        AsyncStorage.setItem(`@profile_subject_${user.uid}`, favoriteSubject),
      ]);
      if (newPassword) {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
      }
      setNewPassword('');
      setCurrentPassword('');
      Alert.alert('Saved', 'Your profile settings have been updated.');
    } catch (error) {
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        Alert.alert('Error', 'Current password is incorrect.');
      } else if (error.code === 'auth/weak-password') {
        Alert.alert('Error', 'New password must be at least 6 characters.');
      } else {
        Alert.alert('Error', error.message || 'Could not save your profile.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } finally {
      navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Auth' }] }));
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Settings</Text>
        <Text style={s.headerSubtitle}>Manage your profile and preferences</Text>
      </View>

      <ScrollView style={s.content} contentContainerStyle={s.contentInner} showsVerticalScrollIndicator={false}>
        <View style={s.section}>
          <Text style={s.sectionTitle}>Profile</Text>
          <View style={s.profileCard}>
            <Text style={s.label}>Name</Text>
            <TextInput style={s.input} placeholder="Enter your name" placeholderTextColor={theme.textMuted} value={name} onChangeText={setName} />
            <Text style={s.label}>Username</Text>
            <TextInput style={s.input} placeholder="Enter your username" placeholderTextColor={theme.textMuted} value={username} onChangeText={setUsername} autoCapitalize="none" />
            <Text style={s.label}>Email</Text>
            <TextInput style={[s.input, s.disabledInput]} value={user?.email || ''} editable={false} />
            <Text style={s.label}>Favorite Subject</Text>
            <TouchableOpacity style={s.subjectButton} onPress={() => setShowSubjects(!showSubjects)}>
              <Text style={[s.subjectText, !favoriteSubject && s.placeholder]}>{favoriteSubject || 'Choose a subject'}</Text>
              <Ionicons name={showSubjects ? 'chevron-up' : 'chevron-down'} size={20} color={theme.textSecondary} />
            </TouchableOpacity>
            {showSubjects && <View style={s.subjectList}>{SUBJECTS.map((subject) => (
              <TouchableOpacity key={subject} style={[s.subjectOption, favoriteSubject === subject && s.subjectOptionActive]} onPress={() => { setFavoriteSubject(subject); setShowSubjects(false); }}>
                <Text style={[s.subjectOptionText, favoriteSubject === subject && s.subjectOptionTextActive]}>{subject}</Text>
                {favoriteSubject === subject && <Ionicons name="checkmark" size={18} color="#FFF" />}
              </TouchableOpacity>
            ))}</View>}
            <Text style={s.label}>New Password</Text>
            <TextInput style={s.input} placeholder="Leave blank to keep current" placeholderTextColor={theme.textMuted} value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            {newPassword ? <>
              <Text style={s.label}>Current Password</Text>
              <TextInput style={s.input} placeholder="Required to change password" placeholderTextColor={theme.textMuted} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
            </> : null}
            <TouchableOpacity style={s.saveButton} onPress={handleSaveProfile} disabled={saving}>
              <Text style={s.saveButtonText}>{saving ? 'Saving...' : 'Save Profile'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Appearance</Text>
          <View style={s.settingRow}>
            <View style={s.settingInfo}>
              <Ionicons name={isDarkMode ? 'moon' : 'sunny'} size={22} color={theme.accent} />
              <Text style={s.settingLabel}>Dark Mode</Text>
            </View>
            <Switch value={isDarkMode} onValueChange={toggleTheme} trackColor={{ false: '#DFE6E9', true: '#7BB3E6' }} thumbColor={isDarkMode ? theme.accent : '#FFF'} />
          </View>
        </View>

        <TouchableOpacity style={s.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#FFF" />
          <Text style={s.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const makeStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.backgroundColor },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20, backgroundColor: theme.cardBackground, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
  headerTitle: { fontSize: 22, fontWeight: '800', color: theme.textPrimary },
  headerSubtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 4 },
  content: { flex: 1 },
  contentInner: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 32 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.textPrimary, marginBottom: 14 },
  profileCard: { backgroundColor: theme.cardBackground, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border },
  label: { fontSize: 14, fontWeight: '600', color: theme.textPrimary, marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: theme.backgroundColor, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 15, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
  disabledInput: { opacity: 0.65 },
  subjectButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.backgroundColor, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: theme.border },
  subjectText: { fontSize: 15, color: theme.textPrimary },
  placeholder: { color: theme.textMuted },
  subjectList: { backgroundColor: theme.cardBackground, borderRadius: 10, marginTop: 8, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  subjectOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
  subjectOptionActive: { backgroundColor: theme.accent },
  subjectOptionText: { fontSize: 14, color: theme.textPrimary },
  subjectOptionTextActive: { color: '#FFF', fontWeight: '600' },
  saveButton: { backgroundColor: theme.accent, borderRadius: 10, height: 48, justifyContent: 'center', alignItems: 'center', marginTop: 18 },
  saveButtonText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.cardBackground, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border },
  settingInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingLabel: { fontSize: 15, color: theme.textPrimary, fontWeight: '500' },
  logoutButton: { flexDirection: 'row', backgroundColor: '#E17055', borderRadius: 12, height: 50, justifyContent: 'center', alignItems: 'center', gap: 8, elevation: 3, shadowColor: '#E17055', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
  logoutButtonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});

export default SettingsScreen;
