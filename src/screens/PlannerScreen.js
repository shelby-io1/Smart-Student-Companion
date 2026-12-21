import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { dateKey, makeId, readStudentData, writeStudentData } from '../services/studentData';
import { useTheme } from '../utils/ThemeContext';
import DatePickerField from '../components/DatePickerField';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const VIEWS = ['Timetable', 'Daily goals', 'Exams', 'Quizzes'];
const PlannerScreen = () => {
  const { theme } = useTheme();
  const s = makeStyles(theme);
  const userId = auth.currentUser?.uid;
  const [view, setView] = useState('Timetable');
  const [day, setDay] = useState(new Date().getDay());
  const [schedule, setSchedule] = useState([]);
  const [goals, setGoals] = useState([]);
  const [exams, setExams] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [modal, setModal] = useState(false);
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [minutes, setMinutes] = useState('30');
  const [examDate, setExamDate] = useState('');
  const [goalDate, setGoalDate] = useState(dateKey());
  const [selectedGoalDate, setSelectedGoalDate] = useState(dateKey());
  const [editingItem, setEditingItem] = useState(null);
  const [savedMessage, setSavedMessage] = useState('');

  const load = useCallback(async () => {
    const [savedSchedule, savedGoals, savedExams, savedQuizzes] = await Promise.all([
      readStudentData(userId, 'schedule'), readStudentData(userId, 'goals'), readStudentData(userId, 'exams'), readStudentData(userId, 'quizzes'),
    ]);
    setSchedule(savedSchedule); setGoals(savedGoals); setExams(savedExams); setQuizzes(savedQuizzes);
  }, [userId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openAdd = () => {
    setEditingItem(null); setTitle(''); setSubject(''); setTime('09:00'); setMinutes('30'); setExamDate(dateKey()); setGoalDate(dateKey()); setModal(true);
  };
  const openEdit = (kind, item) => {
    setEditingItem({ kind, id: item.id });
    setTitle(item.title || ''); setSubject(item.subject || ''); setTime(item.time || '09:00'); setMinutes(String(item.minutes || 30));
    if (kind === 'exams' || kind === 'quizzes') setExamDate(item.date || dateKey());
    if (kind === 'goals') setGoalDate(item.date || dateKey());
    if (kind === 'schedule') setDay(item.day);
    setModal(true);
  };
  const saveItem = async () => {
    if (!title.trim() && view !== 'Timetable') { Alert.alert('Add a title', 'Enter a name first.'); return; }
    if (view === 'Timetable' && !subject.trim()) { Alert.alert('Add a subject', 'Enter a subject first.'); return; }
    const kind = view === 'Timetable' ? 'schedule' : view === 'Daily goals' ? 'goals' : view === 'Exams' ? 'exams' : 'quizzes';
    const isEditing = editingItem?.kind === kind;
    if (view === 'Timetable') {
      const updated = { ...(isEditing ? schedule.find((item) => item.id === editingItem.id) : {}), id: isEditing ? editingItem.id : makeId(), subject: subject.trim(), day, time, minutes: Number(minutes) || 30 };
      const next = (isEditing ? schedule.map((item) => item.id === updated.id ? updated : item) : [...schedule, updated]).sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
      setSchedule(next); await writeStudentData(userId, 'schedule', next);
    } else if (view === 'Daily goals') {
      const updated = { ...(isEditing ? goals.find((item) => item.id === editingItem.id) : {}), id: isEditing ? editingItem.id : makeId(), title: title.trim(), subject: subject.trim(), date: goalDate, minutes: Number(minutes) || 30, completed: isEditing ? goals.find((item) => item.id === editingItem.id)?.completed : false };
      const next = isEditing ? goals.map((item) => item.id === updated.id ? updated : item) : [...goals, updated];
      setSelectedGoalDate(goalDate);
      setGoals(next); await writeStudentData(userId, 'goals', next);
    } else {
      const items = kind === 'exams' ? exams : quizzes;
      const updated = { ...(isEditing ? items.find((item) => item.id === editingItem.id) : {}), id: isEditing ? editingItem.id : makeId(), title: title.trim(), subject: subject.trim(), date: examDate };
      const next = (isEditing ? items.map((item) => item.id === updated.id ? updated : item) : [...items, updated]).sort((a, b) => a.date.localeCompare(b.date));
      if (kind === 'exams') setExams(next); else setQuizzes(next);
      await writeStudentData(userId, kind, next);
    }
    setModal(false); setTimeout(() => setSavedMessage(isEditing ? 'Your changes have been saved.' : `${view === 'Timetable' ? 'Study session' : view === 'Daily goals' ? 'Daily goal' : view.slice(0, -1)} added successfully.`), 250);
  };
  const removeItem = async (kind, id) => {
    const current = kind === 'schedule' ? schedule : kind === 'goals' ? goals : kind === 'exams' ? exams : quizzes;
    const next = current.filter((item) => item.id !== id);
    if (kind === 'schedule') setSchedule(next); else if (kind === 'goals') setGoals(next); else if (kind === 'exams') setExams(next); else setQuizzes(next);
    await writeStudentData(userId, kind, next);
  };
  const toggleGoal = async (id) => {
    const target = goals.find((goal) => goal.id === id);
    const next = goals.map((goal) => goal.id === id ? { ...goal, completed: !goal.completed, completedAt: !goal.completed ? dateKey() : null } : goal);
    setGoals(next); await writeStudentData(userId, 'goals', next);
    setSavedMessage(target?.completed ? 'Goal marked as not completed.' : 'Goal marked as completed.');
  };
  const countdown = (date) => Math.ceil((new Date(`${date}T00:00:00`) - new Date(`${dateKey()}T00:00:00`)) / 86400000);

  return <SafeAreaView style={s.container}>
    <View style={s.header}><Text style={s.heading}>Study Planner</Text><Text style={s.subheading}>Make space for your goals</Text></View>
    <View style={s.tabs}>{VIEWS.map((item) => <TouchableOpacity key={item} onPress={() => setView(item)} style={[s.tab, view === item && s.activeTab]}><Text style={[s.tabText, view === item && s.activeTabText]}>{item}</Text></TouchableOpacity>)}</View>
    <ScrollView contentContainerStyle={s.content}>
      {view === 'Timetable' && <>
        <Text style={s.sectionTitle}>Weekly timetable</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.dayRow}>{DAYS.map((name, index) => <TouchableOpacity key={name} onPress={() => setDay(index)} style={[s.dayChip, day === index && s.selectedDay]}><Text style={[s.dayText, day === index && s.selectedDayText]}>{name.slice(0, 3)}</Text></TouchableOpacity>)}</ScrollView>
        {schedule.filter((item) => item.day === day).length ? schedule.filter((item) => item.day === day).sort((a, b) => a.time.localeCompare(b.time)).map((item) => <View key={item.id} style={s.card}><View style={s.timeBlock}><Text style={s.time}>{item.time}</Text><Text style={s.small}>{item.minutes} min</Text></View><View style={s.flex}><Text style={s.cardTitle}>{item.subject}</Text><Text style={s.caption}>{DAYS[item.day]} study session</Text></View><TouchableOpacity style={s.rowAction} onPress={() => openEdit('schedule', item)} accessibilityLabel={`Edit ${item.subject} session`}><Ionicons name="create-outline" size={19} color={theme.accent} /></TouchableOpacity><TouchableOpacity style={s.rowAction} onPress={() => removeItem('schedule', item.id)} accessibilityLabel={`Delete ${item.subject} session`}><Ionicons name="trash-outline" size={19} color={theme.textMuted} /></TouchableOpacity></View>) : <View style={s.empty}><Ionicons name="calendar-outline" size={34} color={theme.textMuted}/><Text style={s.emptyText}>No sessions on {DAYS[day]} yet</Text></View>}
      </>}
      {view === 'Daily goals' && <>
        <View style={s.sectionHeader}><View><Text style={s.sectionTitle}>Daily goals</Text><Text style={s.caption}>{goals.filter((g) => g.date === selectedGoalDate && g.completed).length} of {goals.filter((g) => g.date === selectedGoalDate).length} completed</Text></View></View>
        <DatePickerField label="Showing goals for" value={selectedGoalDate} onChange={setSelectedGoalDate} theme={theme} />
        {goals.filter((g) => g.date === selectedGoalDate).map((goal) => <View key={goal.id} style={s.card}><TouchableOpacity onPress={() => toggleGoal(goal.id)} style={s.check}><Ionicons name={goal.completed ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={goal.completed ? theme.accent : theme.textMuted}/></TouchableOpacity><View style={s.flex}><Text style={[s.cardTitle, goal.completed && s.strike]}>{goal.title}</Text><Text style={s.caption}>{goal.subject || 'Study'} · {goal.minutes} min</Text></View><TouchableOpacity style={s.rowAction} onPress={() => openEdit('goals', goal)} accessibilityLabel={`Edit ${goal.title}`}><Ionicons name="create-outline" size={19} color={theme.accent}/></TouchableOpacity><TouchableOpacity style={s.rowAction} onPress={() => removeItem('goals', goal.id)} accessibilityLabel={`Delete ${goal.title}`}><Ionicons name="trash-outline" size={19} color={theme.textMuted}/></TouchableOpacity></View>)}
        {!goals.some((g) => g.date === selectedGoalDate) && <View style={s.empty}><Ionicons name="flag-outline" size={34} color={theme.textMuted}/><Text style={s.emptyText}>{selectedGoalDate === dateKey() ? 'Set a small goal and get started' : 'No goals on this date'}</Text></View>}
      </>}
      {view === 'Exams' && <>
        <Text style={s.sectionTitle}>Exam countdown</Text>
        {exams.map((exam) => { const days = countdown(exam.date); return <View key={exam.id} style={s.examCard}><View style={s.flex}><Text style={s.cardTitle}>{exam.title}</Text><Text style={s.caption}>{exam.subject || 'Exam'} · {exam.date}</Text></View><View style={s.countBadge}><Text style={s.count}>{days < 0 ? 'Past' : days === 0 ? 'Today' : days}</Text><Text style={s.caption}>{days > 0 ? 'days left' : ''}</Text></View><TouchableOpacity style={s.rowAction} onPress={() => openEdit('exams', exam)} accessibilityLabel={`Edit ${exam.title}`}><Ionicons name="create-outline" size={19} color={theme.accent}/></TouchableOpacity><TouchableOpacity style={s.rowAction} onPress={() => removeItem('exams', exam.id)} accessibilityLabel={`Delete ${exam.title}`}><Ionicons name="trash-outline" size={19} color={theme.textMuted}/></TouchableOpacity></View>; })}
        {!exams.length && <View style={s.empty}><Ionicons name="hourglass-outline" size={34} color={theme.textMuted}/><Text style={s.emptyText}>Add an exam to start the countdown</Text></View>}
      </>}
      {view === 'Quizzes' && <>
        <Text style={s.sectionTitle}>Quiz tracker</Text>
        {quizzes.map((quiz) => { const days = countdown(quiz.date); return <View key={quiz.id} style={s.examCard}><View style={s.flex}><Text style={s.cardTitle}>{quiz.title}</Text><Text style={s.caption}>{quiz.subject || 'Quiz'} · {quiz.date}</Text></View><View style={s.countBadge}><Text style={s.count}>{days < 0 ? 'Past' : days === 0 ? 'Today' : days}</Text><Text style={s.caption}>{days > 0 ? 'days left' : ''}</Text></View><TouchableOpacity style={s.rowAction} onPress={() => openEdit('quizzes', quiz)} accessibilityLabel={`Edit ${quiz.title}`}><Ionicons name="create-outline" size={19} color={theme.accent}/></TouchableOpacity><TouchableOpacity style={s.rowAction} onPress={() => removeItem('quizzes', quiz.id)} accessibilityLabel={`Delete ${quiz.title}`}><Ionicons name="trash-outline" size={19} color={theme.textMuted}/></TouchableOpacity></View>; })}
        {!quizzes.length && <View style={s.empty}><Ionicons name="help-circle-outline" size={34} color={theme.textMuted}/><Text style={s.emptyText}>Add a quiz to start tracking its countdown</Text></View>}
      </>}
    </ScrollView>
    <TouchableOpacity style={s.fab} onPress={openAdd}><Ionicons name="add" size={27} color="#FFF"/><Text style={s.fabText}>Add {view === 'Timetable' ? 'session' : view === 'Daily goals' ? 'goal' : view === 'Exams' ? 'exam' : 'quiz'}</Text></TouchableOpacity>
    <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}><View style={s.overlay}><ScrollView contentContainerStyle={s.modalScroll} keyboardShouldPersistTaps="handled"><View style={s.modal}><Text style={s.modalTitle}>{editingItem ? 'Edit' : 'Add'} {view === 'Timetable' ? 'study session' : view === 'Daily goals' ? 'daily goal' : view === 'Exams' ? 'exam' : 'quiz'}</Text>
      {view === 'Timetable' ? <>
        <Text style={s.label}>Subject</Text>
        <TextInput style={s.input} placeholder="e.g. Biology" placeholderTextColor={theme.textMuted} value={subject} onChangeText={setSubject} accessibilityLabel="Subject" />
        <Text style={s.label}>Day of week</Text><Text style={s.helper}>Selected: {DAYS[day]}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>{DAYS.map((d, i) => <TouchableOpacity key={d} onPress={() => setDay(i)} style={[s.dayChip, day === i && s.selectedDay]}><Text style={[s.dayText, day === i && s.selectedDayText]}>{d.slice(0, 3)}</Text></TouchableOpacity>)}</ScrollView>
        <Text style={s.label}>Start time</Text>
        <TextInput style={s.input} placeholder="HH:MM (24-hour time)" placeholderTextColor={theme.textMuted} value={time} onChangeText={setTime} accessibilityLabel="Start time, 24-hour format" />
        <Text style={s.label}>Session length</Text>
        <TextInput style={s.input} placeholder="Minutes (e.g. 45)" placeholderTextColor={theme.textMuted} keyboardType="numeric" value={minutes} onChangeText={setMinutes} accessibilityLabel="Session length in minutes" />
      </> : <>
        <Text style={s.label}>{view === 'Daily goals' ? 'Goal' : view === 'Exams' ? 'Exam name' : 'Quiz name'}</Text>
        <TextInput style={s.input} placeholder={view === 'Daily goals' ? 'e.g. Revise chapter 3' : view === 'Exams' ? 'e.g. Biology final' : 'e.g. Chapter 3 quiz'} placeholderTextColor={theme.textMuted} value={title} onChangeText={setTitle} />
        <Text style={s.label}>Subject</Text>
        <TextInput style={s.input} placeholder="e.g. Biology" placeholderTextColor={theme.textMuted} value={subject} onChangeText={setSubject} />
        {view === 'Daily goals' ? <><Text style={s.label}>Estimated study time</Text><TextInput style={s.input} placeholder="Minutes (e.g. 30)" placeholderTextColor={theme.textMuted} keyboardType="numeric" value={minutes} onChangeText={setMinutes} /><DatePickerField label="Goal date" value={goalDate} onChange={setGoalDate} theme={theme} /></> : <DatePickerField label={view === 'Exams' ? 'Exam date' : 'Quiz date'} value={examDate} onChange={setExamDate} theme={theme} />}
      </>}
      <View style={s.modalActions}><TouchableOpacity onPress={() => setModal(false)} style={s.cancel}><Text style={s.cancelText}>Cancel</Text></TouchableOpacity><TouchableOpacity onPress={saveItem} style={s.save}><Text style={s.saveText}>{editingItem ? 'Save changes' : 'Save'}</Text></TouchableOpacity></View>
    </View></ScrollView></View></Modal>
    <Modal visible={!!savedMessage} transparent animationType="fade" onRequestClose={() => setSavedMessage('')}><View style={s.confirmOverlay}><View style={s.confirmCard}><View style={s.confirmIcon}><Ionicons name="checkmark" size={24} color="#FFF"/></View><Text style={s.confirmTitle}>Saved</Text><Text style={s.confirmText}>{savedMessage}</Text><TouchableOpacity style={s.confirmButton} onPress={() => setSavedMessage('')}><Text style={s.saveText}>Done</Text></TouchableOpacity></View></View></Modal>
  </SafeAreaView>;
};

const makeStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.backgroundColor }, header: { padding: 22, backgroundColor: theme.cardBackground, borderBottomColor: theme.borderLight, borderBottomWidth: 1 }, heading: { fontSize: 23, fontWeight: '800', color: theme.textPrimary }, subheading: { color: theme.textSecondary, marginTop: 4 },
  tabs: { flexDirection: 'row', margin: 16, padding: 4, backgroundColor: theme.cardBackground, borderRadius: 12 }, tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 9 }, activeTab: { backgroundColor: theme.accent }, tabText: { color: theme.textSecondary, fontSize: 12, fontWeight: '600' }, activeTabText: { color: '#FFF' }, content: { paddingHorizontal: 18, paddingBottom: 90 }, sectionTitle: { color: theme.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 14 }, sectionHeader: { flexDirection: 'row', justifyContent: 'space-between' }, dayRow: { gap: 8, paddingBottom: 16 }, dayChip: { backgroundColor: theme.cardBackground, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 11, marginRight: 4 }, selectedDay: { backgroundColor: theme.accent }, dayText: { color: theme.textSecondary, fontWeight: '600' }, selectedDayText: { color: '#FFF' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 15, borderRadius: 14, marginBottom: 10, backgroundColor: theme.cardBackground, borderWidth: 1, borderColor: theme.borderLight }, timeBlock: { width: 66 }, time: { color: theme.accent, fontWeight: '800' }, small: { color: theme.textMuted, fontSize: 11, marginTop: 3 }, flex: { flex: 1 }, cardTitle: { color: theme.textPrimary, fontSize: 15, fontWeight: '700' }, caption: { color: theme.textSecondary, fontSize: 12, marginTop: 4 }, empty: { alignItems: 'center', padding: 35, gap: 8 }, emptyText: { color: theme.textSecondary, textAlign: 'center' }, check: { marginRight: 2 }, strike: { textDecorationLine: 'line-through', color: theme.textMuted }, examCard: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.cardBackground, padding: 16, borderRadius: 14, marginBottom: 10 }, countBadge: { minWidth: 60, alignItems: 'center', backgroundColor: theme.backgroundColor, padding: 8, borderRadius: 10 }, count: { color: theme.accent, fontWeight: '800', fontSize: 17 }, rowAction: { width: 32, height: 34, alignItems: 'center', justifyContent: 'center' }, dateFilter: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 8, backgroundColor: theme.cardBackground, borderRadius: 9 }, dateFilterText: { color: theme.accent, fontSize: 11, fontWeight: '700' }, fab: { position: 'absolute', bottom: 18, right: 18, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, height: 52, borderRadius: 26, backgroundColor: theme.accent, elevation: 4 }, fabText: { color: '#FFF', fontWeight: '700' }, overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }, modalScroll: { flexGrow: 1, justifyContent: 'flex-end' }, modal: { backgroundColor: theme.cardBackground, padding: 22, paddingBottom: 32, borderTopLeftRadius: 22, borderTopRightRadius: 22, gap: 10 }, modalTitle: { fontSize: 19, fontWeight: '800', color: theme.textPrimary, marginBottom: 6 }, input: { color: theme.textPrimary, backgroundColor: theme.backgroundColor, borderColor: theme.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12 }, label: { color: theme.textPrimary, fontSize: 13, fontWeight: '700', marginTop: 3 }, helper: { color: theme.textSecondary, fontSize: 11, marginTop: -5 }, modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }, cancel: { paddingVertical: 12, paddingHorizontal: 16 }, cancelText: { color: theme.textSecondary, fontWeight: '600' }, save: { paddingVertical: 12, paddingHorizontal: 24, backgroundColor: theme.accent, borderRadius: 10 }, saveText: { color: '#FFF', fontWeight: '700' }, confirmOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.42)', padding: 24 }, confirmCard: { width: '100%', maxWidth: 340, alignItems: 'center', padding: 24, borderRadius: 18, backgroundColor: theme.cardBackground }, confirmIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00B894', marginBottom: 12 }, confirmTitle: { color: theme.textPrimary, fontWeight: '800', fontSize: 18 }, confirmText: { color: theme.textSecondary, textAlign: 'center', marginTop: 8 }, confirmButton: { backgroundColor: theme.accent, marginTop: 18, paddingHorizontal: 28, paddingVertical: 10, borderRadius: 10 },
});
export default PlannerScreen;
