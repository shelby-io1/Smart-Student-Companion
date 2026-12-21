import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../utils/ThemeContext';

export default function AppearanceSettingsScreen({ navigation }) {
  const { isDarkMode, theme, toggleTheme } = useTheme();
  const s = makeStyles(theme);
  return <SafeAreaView style={s.container}>
    <View style={s.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={s.back} accessibilityLabel="Back"><Ionicons name="arrow-back" size={22} color={theme.textPrimary} /></TouchableOpacity>
      <View><Text style={s.title}>Appearance</Text><Text style={s.subtitle}>Choose how the app looks</Text></View>
    </View>
    <View style={s.row}>
      <View style={s.labelGroup}><Ionicons name={isDarkMode ? 'moon' : 'sunny'} size={22} color={theme.accent} /><View><Text style={s.label}>Dark Mode</Text><Text style={s.hint}>Use a darker color theme</Text></View></View>
      <Switch value={isDarkMode} onValueChange={toggleTheme} trackColor={{ false: '#DFE6E9', true: '#7BB3E6' }} thumbColor={isDarkMode ? theme.accent : '#FFF'} />
    </View>
  </SafeAreaView>;
}

const makeStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.backgroundColor },
  header: { flexDirection: 'row', alignItems: 'center', padding: 18, backgroundColor: theme.cardBackground, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
  back: { padding: 8, marginRight: 8 }, title: { fontSize: 21, fontWeight: '800', color: theme.textPrimary }, subtitle: { fontSize: 13, color: theme.textSecondary, marginTop: 2 },
  row: { margin: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.cardBackground, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border },
  labelGroup: { flexDirection: 'row', alignItems: 'center', gap: 12 }, label: { fontSize: 15, fontWeight: '600', color: theme.textPrimary }, hint: { fontSize: 12, color: theme.textSecondary, marginTop: 3 },
});
