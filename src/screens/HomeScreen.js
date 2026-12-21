import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dateKey, makeId, readStudentData, writeStudentData } from '../services/studentData';
import { useTheme } from '../utils/ThemeContext';

const HomeScreen = () => {
  const { theme } = useTheme(); const s = makeStyles(theme); const userId = auth.currentUser?.uid;
  const [profileName, setProfileName] = useState('');
  const [assignments, setAssignments] = useState([]); const [goals, setGoals] = useState([]); const [logs, setLogs] = useState([]);
  const [clockNow, setClockNow] = useState(new Date());
  const [studySession, setStudySession] = useState(null);
  const load = useCallback(async () => {
    const [a, g, l, savedName, activeSession] = await Promise.all([readStudentData(userId, 'assignments'), readStudentData(userId, 'goals'), readStudentData(userId, 'studyLogs'), AsyncStorage.getItem(`@profile_name_${userId}`), AsyncStorage.getItem(`@student_companion_${userId}_activeStudySession`)]);
    setAssignments(a); setGoals(g); setLogs(l); setProfileName(savedName || '');
    setStudySession(activeSession ? JSON.parse(activeSession) : null);
  }, [userId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    const timer = setInterval(() => setClockNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const now = clockNow; const weekStart = new Date(now); weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7)); weekStart.setHours(0,0,0,0);
  const weekDays = Array.from({length: 7}, (_, i) => { const date = new Date(weekStart); date.setDate(weekStart.getDate() + i); return dateKey(date); });
  const weeklyLogs = logs.filter((log) => weekDays.includes(log.date));
  const weekGoals = goals.filter((goal) => weekDays.includes(goal.date)); const completedWeekGoals = weekGoals.filter((goal) => goal.completed).length;
  const completedGoals = weekGoals.filter((goal) => goal.completed);
  const minutesForDay = (date) => weeklyLogs.filter((log) => log.date === date).reduce((sum, log) => sum + Number(log.minutes || 0), 0) + completedGoals.filter((goal) => goal.date === date).reduce((sum, goal) => sum + Number(goal.minutes || 0), 0);
  const activeSessionDate = studySession ? dateKey(new Date(studySession.startedAt)) : null;
  const activeSessionSeconds = studySession ? Math.max(0, Math.floor((now.getTime() - studySession.startedAt) / 1000)) : 0;
  const activeSessionMinutes = weekDays.includes(activeSessionDate) ? activeSessionSeconds / 60 : 0;
  const weeklyMinutes = weekDays.reduce((sum, date) => sum + minutesForDay(date), 0) + activeSessionMinutes;
  const doneAssignments = assignments.filter((item) => item.completed).length; const completion = assignments.length ? Math.round(doneAssignments / assignments.length * 100) : 0;
  const dailyHours = weekDays.map((date) => (minutesForDay(date) + (date === activeSessionDate ? activeSessionSeconds / 60 : 0)) / 60); const maxHours = Math.max(1, ...dailyHours);
  const toggleStudySession = async () => {
    const activeKey = `@student_companion_${userId}_activeStudySession`;
    if (studySession) {
      const completedAt = Date.now();
      const minutes = Math.max(1, Math.round((completedAt - studySession.startedAt) / 60000));
      const nextLogs = [...logs, { id: makeId(), subject: 'Study session', minutes, date: dateKey(new Date(studySession.startedAt)), startedAt: studySession.startedAt, completedAt }];
      await writeStudentData(userId, 'studyLogs', nextLogs);
      await AsyncStorage.removeItem(activeKey);
      setLogs(nextLogs); setStudySession(null);
      return;
    }
    const nextSession = { startedAt: Date.now() };
    await AsyncStorage.setItem(activeKey, JSON.stringify(nextSession));
    setStudySession(nextSession);
  };
  const formatElapsed = (seconds) => [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');

  const greetingHour = now.getHours();
  const greeting = greetingHour < 12 ? 'Good Morning,' : greetingHour < 17 ? 'Good Afternoon,' : 'Good Evening,';
  const dateText = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  return <SafeAreaView style={s.container}>
    <View style={s.header}>
      <View style={s.greetingBlock}><Text style={s.greeting}>{greeting}</Text><Text style={s.heading}>{profileName || 'Student'}</Text><Text style={s.subheading}>{auth.currentUser?.email || 'Your study overview'}</Text></View>
      <View style={s.clockBlock}><TouchableOpacity style={[s.timerButton, studySession && s.timerButtonActive]} onPress={toggleStudySession} accessibilityRole="button" accessibilityLabel={studySession ? 'Stop study timer' : 'Start study timer'}><Ionicons name={studySession ? 'stop-circle-outline' : 'timer-outline'} size={18} color="#FFF"/><Text style={s.timerText}>{studySession ? formatElapsed(activeSessionSeconds) : 'Start study timer'}</Text></TouchableOpacity><Text style={s.clockDate}>{dateText}</Text></View>
    </View>
    <ScrollView contentContainerStyle={s.content}>
      <View style={s.statGrid}>
        <View style={s.statCard}><View style={[s.statIcon,{backgroundColor:'#4A90D920'}]}><Ionicons name="time-outline" size={20} color={theme.accent}/></View><Text style={s.statValue}>{(weeklyMinutes / 60).toFixed(1)}h</Text><Text style={s.statLabel}>Study this week</Text></View>
        <View style={s.statCard}><View style={[s.statIcon,{backgroundColor:'#00B89420'}]}><Ionicons name="checkmark-done-outline" size={20} color="#00B894"/></View><Text style={s.statValue}>{doneAssignments}<Text style={s.statTotal}>/{assignments.length}</Text></Text><Text style={s.statLabel}>Assignments done</Text></View>
        <View style={s.statCard}><View style={[s.statIcon,{backgroundColor:'#6C63FF20'}]}><Ionicons name="trending-up-outline" size={20} color="#6C63FF"/></View><Text style={s.statValue}>{completion}%</Text><Text style={s.statLabel}>Academic progress</Text></View>
        <View style={s.statCard}><View style={[s.statIcon,{backgroundColor:'#FDCB6E30'}]}><Ionicons name="flag-outline" size={20} color="#D99A00"/></View><Text style={s.statValue}>{completedWeekGoals}<Text style={s.statTotal}>/{weekGoals.length}</Text></Text><Text style={s.statLabel}>Goals this week</Text></View>
      </View>
      <View style={s.panel}><View style={s.panelHeader}><View><Text style={s.panelTitle}>Weekly study hours</Text><Text style={s.caption}>Time you logged each day</Text></View><Ionicons name="bar-chart-outline" size={21} color={theme.accent}/></View>
        <View style={s.chart}>{dailyHours.map((hours, index) => <View key={weekDays[index]} style={s.chartCol}><Text style={s.barValue}>{hours > 0 ? hours.toFixed(hours < 1 ? 1 : 0) : ''}</Text><View style={s.barTrack}><View style={[s.bar,{height:`${Math.max(hours > 0 ? 6 : 0, hours / maxHours * 100)}%`}]} /></View><Text style={s.dayLabel}>{['M','T','W','T','F','S','S'][index]}</Text></View>)}</View>
      </View>
      <View style={s.panel}><View style={s.panelHeader}><Text style={s.panelTitle}>This week</Text><Text style={s.caption}>{weekDays[0]} — {weekDays[6]}</Text></View><View style={s.progressTrack}><View style={[s.progressFill,{width:`${completion}%`}]} /></View><Text style={s.progressCaption}>{doneAssignments} of {assignments.length} assignments completed</Text><View style={s.divider}/><View style={s.row}><Ionicons name="book-outline" size={18} color={theme.accent}/><Text style={s.rowText}>Estimated study time</Text><Text style={s.rowValue}>{Math.floor(weeklyMinutes / 60)}h {weeklyMinutes % 60}m</Text></View><View style={s.row}><Ionicons name="checkmark-circle-outline" size={18} color="#00B894"/><Text style={s.rowText}>Daily goals completed</Text><Text style={s.rowValue}>{completedWeekGoals}/{weekGoals.length}</Text></View></View>
      <View style={s.panel}><Text style={s.panelTitle}>Study activity</Text>{studySession && <View style={s.sessionRow}><View style={[s.sessionDot, s.activeDot]}/><View style={s.flex}><Text style={s.rowText}>Current study session</Text><Text style={s.caption}>Timer running</Text></View><Text style={s.rowValue}>{formatElapsed(activeSessionSeconds)}</Text></View>}{weeklyLogs.slice(-5).reverse().map((log) => <View key={`log-${log.id}`} style={s.sessionRow}><View style={s.sessionDot}/><View style={s.flex}><Text style={s.rowText}>{log.subject}</Text><Text style={s.caption}>{log.date}</Text></View><Text style={s.rowValue}>{log.minutes} min</Text></View>)}{completedGoals.slice(-5).reverse().map((goal) => <View key={`goal-${goal.id}`} style={s.sessionRow}><View style={s.sessionDot}/><View style={s.flex}><Text style={s.rowText}>{goal.subject || goal.title}</Text><Text style={s.caption}>{goal.date} · goal completed</Text></View><Text style={s.rowValue}>{goal.minutes} min</Text></View>)}{!weeklyLogs.length && !completedGoals.length && !studySession && <Text style={s.empty}>Start the study timer or complete study goals to build your weekly report.</Text>}</View>
    </ScrollView>
  </SafeAreaView>;
};
const makeStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.backgroundColor },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.headerBg, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 30, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  greetingBlock: { flex: 1 },
  greeting: { fontSize: 14, color: theme.headerText, opacity: 0.8 },
  heading: { fontSize: 24, fontWeight: '800', color: theme.headerText, marginTop: 2 },
  subheading: { fontSize: 12, color: theme.headerText, opacity: 0.7, marginTop: 4 },
  clockBlock: { alignItems: 'flex-end', marginLeft: 12, maxWidth: '52%' },
  timerButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)' },
  timerButtonActive: { backgroundColor: '#E17055' },
  timerText: { color: theme.headerText, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  clockDate: { fontSize: 11, color: theme.headerText, opacity: 0.8, marginTop: 7, textAlign: 'right' },
  content: { padding: 16, paddingBottom: 30 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statCard: { width: '48%', flexGrow: 1, minWidth: 145, backgroundColor: theme.cardBackground, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: theme.borderLight },
  statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statValue: { fontSize: 23, fontWeight: '800', color: theme.textPrimary },
  statTotal: { fontSize: 14, color: theme.textMuted, fontWeight: '600' },
  statLabel: { fontSize: 11, color: theme.textSecondary, marginTop: 3 },
  panel: { backgroundColor: theme.cardBackground, borderRadius: 15, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: theme.borderLight },
  panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  panelTitle: { fontSize: 15, fontWeight: '700', color: theme.textPrimary },
  caption: { fontSize: 11, color: theme.textSecondary, marginTop: 4 },
  chart: { height: 142, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 10 },
  chartCol: { flex: 1, alignItems: 'center', height: '100%' },
  barValue: { height: 15, fontSize: 10, color: theme.textMuted },
  barTrack: { height: 92, width: 20, justifyContent: 'flex-end', backgroundColor: theme.backgroundColor, borderRadius: 7, overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: theme.accent, borderRadius: 7 },
  dayLabel: { fontSize: 10, color: theme.textSecondary, marginTop: 6 },
  progressTrack: { height: 8, backgroundColor: theme.backgroundColor, borderRadius: 6, overflow: 'hidden', marginTop: 15 },
  progressFill: { height: '100%', backgroundColor: theme.accent, borderRadius: 6 },
  progressCaption: { fontSize: 11, color: theme.textSecondary, marginTop: 7 },
  divider: { height: 1, backgroundColor: theme.borderLight, marginVertical: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 5 },
  rowText: { flex: 1, fontSize: 12, color: theme.textPrimary },
  rowValue: { fontSize: 12, fontWeight: '700', color: theme.textPrimary },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  sessionDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent },
  activeDot: { backgroundColor: '#00B894' },
  flex: { flex: 1 },
  empty: { fontSize: 12, color: theme.textMuted, marginTop: 12 },
});
export default HomeScreen;
