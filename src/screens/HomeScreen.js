import React, { useEffect, useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth, getNotes } from '../services/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../utils/ThemeContext';

const QUICK_ACTIONS = [
  { icon: 'book-outline', label: 'Notes', screen: 'Notes', color: '#6C63FF' },
  { icon: 'compass-outline', label: 'Explore', screen: 'Explore', color: '#00B894' },
  { icon: 'settings-outline', label: 'Settings', screen: 'Settings', color: '#FDCB6E' },
];

const HomeScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const s = makeStyles(theme);

  const [user, setUser] = useState(auth.currentUser);
  const [recentNotes, setRecentNotes] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [displayName, setDisplayName] = useState('');


  const loadRecentNotes = useCallback(async () => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        const notes = await getNotes(currentUser.uid);
        setRecentNotes(notes.slice(0, 3));
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
    setUser(auth.currentUser);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRecentNotes();
      const currentUser = auth.currentUser;
      setUser(currentUser);
      if (currentUser) {
        AsyncStorage.getItem(`@profile_name_${currentUser.uid}`).then((savedName) => {
          setDisplayName(savedName || '');
        }).catch(() => {});
      }
    }, [loadRecentNotes])
  );

  const openProfileSettings = () => navigation.navigate('Settings', { openProfile: true });

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecentNotes();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{greeting},</Text>
          <Text style={s.userName}>{displayName || 'Student'}</Text>
          {user && <Text style={s.userEmail}>{user.email}</Text>}
        </View>
        <TouchableOpacity style={s.editBtn} onPress={openProfileSettings}>
          <Ionicons name="person-outline" size={18} color="#FFF" />
          <Text style={s.editText}>Profile</Text>
        </TouchableOpacity>
      </View>

      <View style={s.quickActions}>
        <Text style={s.sectionTitle}>Quick Actions</Text>
        <View style={s.actionGrid}>
          {QUICK_ACTIONS.map((action, index) => (
            <TouchableOpacity
              key={index}
              style={[s.actionCard, { backgroundColor: action.color + '15' }]}
              onPress={() => navigation.navigate(action.screen)}
            >
              <View style={[s.actionIcon, { backgroundColor: action.color }]}>
                <Ionicons name={action.icon} size={24} color="#FFF" />
              </View>
              <Text style={s.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={s.recentSection}>
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Recent Notes</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Notes')}>
            <Text style={s.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        {recentNotes.length === 0 ? (
          <View style={s.emptyState}>
            <Ionicons name="document-text-outline" size={40} color={theme.textMuted} />
            <Text style={s.emptyText}>No notes yet</Text>
            <Text style={s.emptySubtext}>Start adding notes in the Notes section</Text>
          </View>
        ) : (
          <FlatList
            data={recentNotes}
            keyExtractor={(item) => item.id}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderItem={({ item }) => (
              <View style={s.noteItem}>
                <View style={s.noteDot} />
                <View style={s.noteContent}>
                  <Text style={s.noteTitle}>{item.title}</Text>
                  <Text style={s.noteDesc} numberOfLines={1}>{item.description}</Text>
                </View>
              </View>
            )}
          />
        )}
      </View>

    </SafeAreaView>
  );
};

const makeStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.backgroundColor },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: theme.headerBg, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 30,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
  },
  greeting: { fontSize: 14, color: theme.headerText, opacity: 0.8 },
  userName: { fontSize: 24, fontWeight: '800', color: theme.headerText, marginTop: 2 },
  userEmail: { fontSize: 12, color: theme.headerText, opacity: 0.7, marginTop: 4 },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16,
    paddingVertical: 10, borderRadius: 20,
  },
  editText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  quickActions: { paddingHorizontal: 24, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: theme.textPrimary, marginBottom: 14 },
  actionGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  actionCard: { flex: 1, alignItems: 'center', paddingVertical: 20, borderRadius: 16, marginHorizontal: 4 },
  actionIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  actionLabel: { fontSize: 13, fontWeight: '600', color: theme.textPrimary },
  recentSection: { flex: 1, paddingHorizontal: 24, marginTop: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  seeAll: { fontSize: 14, color: theme.accent, fontWeight: '600' },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontSize: 16, fontWeight: '600', color: theme.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: theme.textMuted, marginTop: 4 },
  noteItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: theme.cardBackground,
    padding: 14, borderRadius: 12, marginBottom: 8, elevation: 1,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  noteDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent, marginRight: 12 },
  noteContent: { flex: 1 },
  noteTitle: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
  noteDesc: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
});

export default HomeScreen;
