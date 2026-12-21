import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { useTheme } from '../utils/ThemeContext';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'History', 'Art'];

export default function ProfileSettingsScreen({ navigation }) {
  const { theme } = useTheme();
  const s = makeStyles(theme);
  const user = auth.currentUser;
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [favoriteSubject, setFavoriteSubject] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);
  const [dialog, setDialog] = useState(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (user) Promise.all([
      AsyncStorage.getItem(`@profile_name_${user.uid}`),
      AsyncStorage.getItem(`@profile_username_${user.uid}`),
      AsyncStorage.getItem(`@profile_subject_${user.uid}`),
    ]).then(([n, u, subject]) => {
      if (active) { setName(n || ''); setUsername(u || ''); setFavoriteSubject(subject || ''); }
    }).catch(() => {});
    return () => { active = false; };
  }, [user?.uid]));

  const saveProfile = async () => {
    if (!user) return;
    if (newPassword && !currentPassword) return setDialog({ title: 'Current password required', message: 'Enter your current password to change it.', error: true });
    if (newPassword && newPassword.length < 6) return setDialog({ title: 'Password too short', message: 'New password must be at least 6 characters.', error: true });
    setSaving(true);
    try {
      await Promise.all([
        AsyncStorage.setItem(`@profile_name_${user.uid}`, name.trim()),
        AsyncStorage.setItem(`@profile_username_${user.uid}`, username.trim()),
        AsyncStorage.setItem(`@profile_subject_${user.uid}`, favoriteSubject),
      ]);
      if (newPassword) {
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
        await updatePassword(user, newPassword);
      }
      setNewPassword(''); setCurrentPassword('');
      setDialog({ title: 'Profile saved', message: 'Your profile settings have been updated.' });
    } catch (error) {
      const message = error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential'
        ? 'Current password is incorrect.' : error.message || 'Could not save your profile.';
      setDialog({ title: 'Could not save profile', message, error: true });
    } finally { setSaving(false); }
  };

  return <SafeAreaView style={s.container}>
    <View style={s.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={s.back} accessibilityLabel="Back"><Ionicons name="arrow-back" size={22} color={theme.textPrimary} /></TouchableOpacity>
      <View><Text style={s.title}>Profile</Text><Text style={s.subtitle}>Your personal details</Text></View>
    </View>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.label}>Name</Text><TextInput style={s.input} placeholder="Enter your name" placeholderTextColor={theme.textMuted} value={name} onChangeText={setName} />
      <Text style={s.label}>Username</Text><TextInput style={s.input} placeholder="Enter your username" placeholderTextColor={theme.textMuted} value={username} onChangeText={setUsername} autoCapitalize="none" />
      <Text style={s.label}>Email</Text><TextInput style={[s.input, s.disabled]} value={user?.email || ''} editable={false} />
      <Text style={s.label}>Favorite Subject</Text>
      <TouchableOpacity style={s.subjectButton} onPress={() => setShowSubjects(!showSubjects)}><Text style={[s.subjectText, !favoriteSubject && s.placeholder]}>{favoriteSubject || 'Choose a subject'}</Text><Ionicons name={showSubjects ? 'chevron-up' : 'chevron-down'} size={20} color={theme.textSecondary} /></TouchableOpacity>
      {showSubjects && <View style={s.subjectList}>{SUBJECTS.map((subject) => <TouchableOpacity key={subject} style={[s.subjectOption, favoriteSubject === subject && s.subjectActive]} onPress={() => { setFavoriteSubject(subject); setShowSubjects(false); }}><Text style={[s.subjectOptionText, favoriteSubject === subject && s.subjectOptionActive]}>{subject}</Text></TouchableOpacity>)}</View>}
      <Text style={s.label}>New Password</Text><TextInput style={s.input} placeholder="Leave blank to keep current" placeholderTextColor={theme.textMuted} value={newPassword} onChangeText={setNewPassword} secureTextEntry />
      {!!newPassword && <><Text style={s.label}>Current Password</Text><TextInput style={s.input} placeholder="Required to change password" placeholderTextColor={theme.textMuted} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry /></>}
      <TouchableOpacity style={s.saveButton} onPress={saveProfile} disabled={saving}>{saving ? <ActivityIndicator color="#FFF" /> : <Text style={s.saveText}>Save Profile</Text>}</TouchableOpacity>
    </ScrollView>
    <Modal transparent visible={!!dialog} animationType="fade" onRequestClose={() => setDialog(null)}>
      <View style={s.dialogOverlay}>
        <View style={s.dialogCard}>
          <View style={[s.dialogIcon, dialog?.error && s.dialogErrorIcon]}>
            <Ionicons name={dialog?.error ? 'alert-circle-outline' : 'checkmark'} size={25} color="#FFF" />
          </View>
          <Text style={s.dialogTitle}>{dialog?.title}</Text>
          <Text style={s.dialogMessage}>{dialog?.message}</Text>
          <TouchableOpacity style={s.dialogButton} onPress={() => setDialog(null)} accessibilityRole="button">
            <Text style={s.saveText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}

const makeStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.backgroundColor },
  header: { flexDirection: 'row', alignItems: 'center', padding: 18, backgroundColor: theme.cardBackground, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
  back: { padding: 8, marginRight: 8 }, title: { fontSize: 21, fontWeight: '800', color: theme.textPrimary }, subtitle: { fontSize: 13, color: theme.textSecondary, marginTop: 2 },
  content: { padding: 22, paddingBottom: 36 }, label: { fontSize: 14, fontWeight: '600', color: theme.textPrimary, marginBottom: 7, marginTop: 14 },
  input: { backgroundColor: theme.cardBackground, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 15, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border }, disabled: { opacity: 0.65 },
  subjectButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.cardBackground, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: theme.border }, subjectText: { fontSize: 15, color: theme.textPrimary }, placeholder: { color: theme.textMuted },
  subjectList: { backgroundColor: theme.cardBackground, borderRadius: 10, marginTop: 8, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' }, subjectOption: { paddingVertical: 11, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: theme.borderLight }, subjectActive: { backgroundColor: theme.accent }, subjectOptionText: { fontSize: 14, color: theme.textPrimary }, subjectOptionActive: { color: '#FFF', fontWeight: '600' },
  saveButton: { backgroundColor: theme.accent, borderRadius: 10, height: 48, justifyContent: 'center', alignItems: 'center', marginTop: 22 }, saveText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  dialogOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.48)', padding: 24 },
  dialogCard: { width: '100%', maxWidth: 360, alignItems: 'center', padding: 24, borderRadius: 20, backgroundColor: theme.cardBackground, borderWidth: 1, borderColor: theme.borderLight },
  dialogIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#00B894', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  dialogErrorIcon: { backgroundColor: '#E17055' },
  dialogTitle: { color: theme.textPrimary, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  dialogMessage: { color: theme.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
  dialogButton: { minWidth: 110, height: 44, paddingHorizontal: 22, borderRadius: 11, backgroundColor: theme.accent, alignItems: 'center', justifyContent: 'center', marginTop: 22 },
});
