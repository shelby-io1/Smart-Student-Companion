import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Modal, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { cancelAssignmentReminder, scheduleAssignmentReminder } from '../services/notifications';
import { dateKey, makeId, readStudentData, writeStudentData } from '../services/studentData';
import { useTheme } from '../utils/ThemeContext';
import DatePickerField from '../components/DatePickerField';

const PRIORITIES = ['Low', 'Medium', 'High'];
const AssignmentScreen = () => {
  const { theme } = useTheme(); const s = makeStyles(theme); const userId = auth.currentUser?.uid;
  const [items, setItems] = useState([]); const [filter, setFilter] = useState('Active'); const [modal, setModal] = useState(false);
  const [title, setTitle] = useState(''); const [subject, setSubject] = useState(''); const [deadline, setDeadline] = useState(dateKey()); const [priority, setPriority] = useState('Medium'); const [reminder, setReminder] = useState(true); const [editingId, setEditingId] = useState(null); const [savedMessage, setSavedMessage] = useState('');
  const load = useCallback(async () => setItems(await readStudentData(userId, 'assignments')), [userId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const openAdd = () => { setEditingId(null); setTitle(''); setSubject(''); setDeadline(dateKey()); setPriority('Medium'); setReminder(true); setModal(true); };
  const openEdit = (item) => { setEditingId(item.id); setTitle(item.title); setSubject(item.subject || ''); setDeadline(item.deadline || dateKey()); setPriority(item.priority || 'Medium'); setReminder(Boolean(item.reminder)); setModal(true); };
  const save = async () => {
    if (!title.trim()) { Alert.alert('Missing title', 'Enter an assignment title.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(new Date(`${deadline}T00:00:00`).getTime())) { Alert.alert('Check the deadline', 'Choose a valid deadline from the calendar.'); return; }
    const previous = items.find((item) => item.id === editingId);
    const assignment = { ...(previous || {}), id: editingId || makeId(), title: title.trim(), subject: subject.trim(), deadline, priority, reminder, completed: previous?.completed || false, createdAt: previous?.createdAt || new Date().toISOString() };
    if (previous?.notificationId) await cancelAssignmentReminder(previous.notificationId).catch(() => {});
    assignment.notificationId = reminder && !assignment.completed ? await scheduleAssignmentReminder(assignment).catch(() => null) : null;
    const next = (editingId ? items.map((item) => item.id === editingId ? assignment : item) : [...items, assignment]).sort((a,b) => a.deadline.localeCompare(b.deadline));
    try {
      await writeStudentData(userId, 'assignments', next);
      setItems(next); setModal(false); setTitle(''); setSubject(''); setDeadline(dateKey()); setPriority('Medium'); setReminder(true); setEditingId(null);
      setTimeout(() => setSavedMessage(editingId ? 'Assignment changes saved.' : 'Assignment added successfully.'), 250);
    } catch (_) { Alert.alert('Could not save', 'Please try again.'); }
  };
  const toggle = async (id) => {
    const target = items.find((item) => item.id === id);
    const completing = !target?.completed;
    if (completing && target?.notificationId) await cancelAssignmentReminder(target.notificationId).catch(() => {});
    let notificationId = target?.notificationId || null;
    if (!completing && target?.reminder) {
      try { notificationId = await scheduleAssignmentReminder(target); } catch (_) {}
    }
    const next = items.map((item) => item.id === id ? { ...item, completed: completing, completedAt: completing ? new Date().toISOString() : null, notificationId: completing ? null : notificationId } : item);
    setItems(next); await writeStudentData(userId, 'assignments', next);
    setSavedMessage(completing ? 'Assignment marked complete.' : 'Assignment marked active.');
  };
  const remove = async (id) => {
    const target = items.find((item) => item.id === id);
    await cancelAssignmentReminder(target?.notificationId).catch(() => {});
    const next = items.filter((item) => item.id !== id); setItems(next); await writeStudentData(userId, 'assignments', next);
  };
  const today = new Date(); today.setHours(0,0,0,0); const dueDays = (date) => Math.ceil((new Date(`${date}T00:00:00`) - today) / 86400000);
  const visible = items.filter((item) => filter === 'All' || (filter === 'Done' ? item.completed : !item.completed));
  const dueSoon = items.filter((item) => !item.completed && item.reminder && dueDays(item.deadline) >= 0 && dueDays(item.deadline) <= 1);

  return <SafeAreaView style={s.container}>
    <View style={s.header}><View><Text style={s.heading}>Assignments</Text><Text style={s.subheading}>Keep every deadline in reach</Text></View><View style={s.total}><Text style={s.totalNumber}>{items.filter((i) => !i.completed).length}</Text><Text style={s.totalLabel}>open</Text></View></View>
    <ScrollView contentContainerStyle={s.content}>
      {!!dueSoon.length && <View style={s.reminderBanner}><Ionicons name="notifications-outline" size={20} color={theme.accent}/><Text style={s.reminderText}>{dueSoon.length === 1 ? `${dueSoon[0].title} is due ${dueDays(dueSoon[0].deadline) === 0 ? 'today' : 'tomorrow'}.` : `${dueSoon.length} assignments are due today or tomorrow.`}</Text></View>}
      <View style={s.filters}>{['Active', 'Done', 'All'].map((value) => <TouchableOpacity key={value} style={[s.filter, filter === value && s.filterActive]} onPress={() => setFilter(value)}><Text style={[s.filterText, filter === value && s.filterActiveText]}>{value}</Text></TouchableOpacity>)}</View>
      {visible.map((item) => { const left = dueDays(item.deadline); const overdue = left < 0 && !item.completed; return <View key={item.id} style={[s.card, item.completed && s.completedCard]}>
        <TouchableOpacity onPress={() => toggle(item.id)} style={s.check}><Ionicons name={item.completed ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={item.completed ? theme.accent : theme.textMuted}/></TouchableOpacity>
        <View style={s.flex}><View style={s.titleRow}><Text style={[s.cardTitle, item.completed && s.strike]}>{item.title}</Text><View style={[s.priorityBadge, item.priority === 'High' && s.high, item.priority === 'Low' && s.low]}><Text style={[s.priorityText, item.priority === 'High' && s.highText]}>{item.priority}</Text></View></View>
          <Text style={s.caption}>{item.subject || 'General'} · {item.deadline}</Text><Text style={[s.dueText, overdue && s.overdue]}>{item.completed ? 'Completed' : overdue ? `${Math.abs(left)} day${left === -1 ? '' : 's'} overdue` : left === 0 ? 'Due today' : left === 1 ? 'Due tomorrow' : `${left} days left`}</Text>
          <View style={s.meta}><Ionicons name={item.reminder ? 'notifications' : 'notifications-off-outline'} size={14} color={theme.textMuted}/><Text style={s.metaText}>{item.reminder ? 'Reminder on' : 'Reminder off'}</Text></View>
        </View><TouchableOpacity style={s.rowAction} onPress={() => openEdit(item)} accessibilityLabel={`Edit ${item.title}`}><Ionicons name="create-outline" size={19} color={theme.accent}/></TouchableOpacity><TouchableOpacity style={s.rowAction} onPress={() => remove(item.id)} accessibilityLabel={`Delete ${item.title}`}><Ionicons name="trash-outline" size={19} color={theme.textMuted}/></TouchableOpacity>
      </View>; })}
      {!visible.length && <View style={s.empty}><Ionicons name="checkmark-done-outline" size={38} color={theme.textMuted}/><Text style={s.emptyText}>{filter === 'Done' ? 'No completed assignments yet' : 'No assignments here'}</Text><Text style={s.caption}>Add an assignment to track its deadline.</Text></View>}
    </ScrollView>
    <TouchableOpacity style={s.fab} onPress={openAdd}><Ionicons name="add" size={25} color="#FFF"/><Text style={s.fabText}>Assignment</Text></TouchableOpacity>
    <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}><View style={s.overlay}><ScrollView contentContainerStyle={s.modalScroll} keyboardShouldPersistTaps="handled"><View style={s.modal}><Text style={s.modalTitle}>{editingId ? 'Edit assignment' : 'New assignment'}</Text><Text style={s.label}>Assignment title</Text><TextInput style={s.input} placeholder="e.g. Biology lab report" placeholderTextColor={theme.textMuted} value={title} onChangeText={setTitle}/><Text style={s.label}>Subject or course</Text><TextInput style={s.input} placeholder="e.g. Biology" placeholderTextColor={theme.textMuted} value={subject} onChangeText={setSubject}/><DatePickerField label="Deadline" value={deadline} onChange={setDeadline} theme={theme}/><Text style={s.label}>Priority</Text><View style={s.priorityRow}>{PRIORITIES.map((p) => <TouchableOpacity key={p} onPress={() => setPriority(p)} style={[s.priorityChoice, priority === p && s.prioritySelected]}><Text style={[s.priorityChoiceText, priority === p && s.prioritySelectedText]}>{p}</Text></TouchableOpacity>)}</View><View style={s.reminderRow}><View style={s.reminderInfo}><Ionicons name="notifications-outline" size={20} color={theme.accent}/><Text style={s.label}>Deadline reminder</Text></View><Switch value={reminder} onValueChange={setReminder} trackColor={{false: theme.border, true: theme.accent}} thumbColor="#FFF"/></View><Text style={s.hint}>Reminder appears in the app when this assignment is due today or tomorrow.</Text><View style={s.actions}><TouchableOpacity onPress={() => setModal(false)} style={s.cancel}><Text style={s.cancelText}>Cancel</Text></TouchableOpacity><TouchableOpacity onPress={save} style={s.save}><Text style={s.saveText}>{editingId ? 'Save changes' : 'Add assignment'}</Text></TouchableOpacity></View></View></ScrollView></View></Modal>
    <Modal visible={!!savedMessage} transparent animationType="fade" onRequestClose={() => setSavedMessage('')}><View style={s.confirmOverlay}><View style={s.confirmCard}><View style={s.confirmIcon}><Ionicons name="checkmark" size={24} color="#FFF"/></View><Text style={s.confirmTitle}>Saved</Text><Text style={s.confirmText}>{savedMessage}</Text><TouchableOpacity style={s.confirmButton} onPress={() => setSavedMessage('')}><Text style={s.saveText}>Done</Text></TouchableOpacity></View></View></Modal>
    <Modal visible={!!savedMessage} transparent animationType="fade" onRequestClose={() => setSavedMessage('')}><View style={s.confirmOverlay}><View style={s.confirmCard}><View style={s.confirmIcon}><Ionicons name="checkmark" size={24} color="#FFF"/></View><Text style={s.confirmTitle}>Saved</Text><Text style={s.confirmText}>{savedMessage}</Text><TouchableOpacity style={s.confirmButton} onPress={() => setSavedMessage('')}><Text style={s.saveText}>Done</Text></TouchableOpacity></View></View></Modal>
  </SafeAreaView>;
};
const makeStyles = (theme) => StyleSheet.create({
  container:{flex:1,backgroundColor:theme.backgroundColor},header:{paddingHorizontal:22,paddingVertical:18,backgroundColor:theme.cardBackground,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:theme.borderLight},heading:{fontSize:23,fontWeight:'800',color:theme.textPrimary},subheading:{color:theme.textSecondary,marginTop:4},total:{alignItems:'center',backgroundColor:theme.backgroundColor,paddingHorizontal:15,paddingVertical:7,borderRadius:12},totalNumber:{fontWeight:'800',fontSize:18,color:theme.accent},totalLabel:{fontSize:11,color:theme.textMuted},content:{padding:18,paddingBottom:92},reminderBanner:{flexDirection:'row',alignItems:'center',gap:9,padding:13,backgroundColor:theme.cardBackground,borderWidth:1,borderColor:theme.border,borderRadius:12,marginBottom:16},reminderText:{flex:1,color:theme.textPrimary,fontSize:13,fontWeight:'600'},filters:{flexDirection:'row',gap:8,marginBottom:15},filter:{paddingVertical:8,paddingHorizontal:17,borderRadius:18,backgroundColor:theme.cardBackground},filterActive:{backgroundColor:theme.accent},filterText:{color:theme.textSecondary,fontWeight:'600',fontSize:13},filterActiveText:{color:'#FFF'},card:{flexDirection:'row',alignItems:'flex-start',gap:6,padding:15,marginBottom:10,borderRadius:14,backgroundColor:theme.cardBackground,borderWidth:1,borderColor:theme.borderLight},completedCard:{opacity:0.75},check:{paddingTop:1},flex:{flex:1},titleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},cardTitle:{flex:1,color:theme.textPrimary,fontSize:15,fontWeight:'700'},strike:{textDecorationLine:'line-through',color:theme.textMuted},caption:{color:theme.textSecondary,fontSize:12,marginTop:4},dueText:{color:theme.accent,fontSize:12,fontWeight:'700',marginTop:7},overdue:{color:'#E17055'},priorityBadge:{backgroundColor:theme.backgroundColor,paddingHorizontal:8,paddingVertical:4,borderRadius:8},priorityText:{fontSize:10,color:theme.textSecondary,fontWeight:'700'},high:{backgroundColor:'#E1705520'},highText:{color:'#E17055'},low:{backgroundColor:'#00B89420'},meta:{flexDirection:'row',alignItems:'center',gap:5,marginTop:7},metaText:{fontSize:11,color:theme.textMuted},rowAction:{width:30,height:34,alignItems:'center',justifyContent:'center'},empty:{alignItems:'center',paddingVertical:50,gap:8},emptyText:{color:theme.textPrimary,fontWeight:'700',fontSize:16},fab:{position:'absolute',right:18,bottom:18,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:18,height:52,borderRadius:26,backgroundColor:theme.accent,elevation:4},fabText:{color:'#FFF',fontWeight:'700'},overlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.5)'},modalScroll:{flexGrow:1,justifyContent:'flex-end'},modal:{backgroundColor:theme.cardBackground,padding:22,paddingBottom:32,borderTopLeftRadius:22,borderTopRightRadius:22,gap:11},modalTitle:{fontSize:19,fontWeight:'800',color:theme.textPrimary,marginBottom:5},input:{color:theme.textPrimary,backgroundColor:theme.backgroundColor,borderColor:theme.border,borderWidth:1,borderRadius:10,paddingHorizontal:13,paddingVertical:12},label:{fontSize:13,color:theme.textPrimary,fontWeight:'600'},priorityRow:{flexDirection:'row',gap:8},priorityChoice:{flex:1,alignItems:'center',padding:10,backgroundColor:theme.backgroundColor,borderRadius:9},prioritySelected:{backgroundColor:theme.accent},priorityChoiceText:{color:theme.textSecondary,fontWeight:'600'},prioritySelectedText:{color:'#FFF'},reminderRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},reminderInfo:{flexDirection:'row',alignItems:'center',gap:8},hint:{fontSize:11,color:theme.textMuted,lineHeight:15},actions:{flexDirection:'row',justifyContent:'flex-end',gap:10,marginTop:4},cancel:{paddingVertical:12,paddingHorizontal:16},cancelText:{color:theme.textSecondary,fontWeight:'600'},save:{paddingVertical:12,paddingHorizontal:24,backgroundColor:theme.accent,borderRadius:10},saveText:{color:'#FFF',fontWeight:'700'},confirmOverlay:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'rgba(0,0,0,0.42)',padding:24},confirmCard:{width:'100%',maxWidth:340,alignItems:'center',padding:24,borderRadius:18,backgroundColor:theme.cardBackground},confirmIcon:{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:'#00B894',marginBottom:12},confirmTitle:{color:theme.textPrimary,fontWeight:'800',fontSize:18},confirmText:{color:theme.textSecondary,textAlign:'center',marginTop:8},confirmButton:{backgroundColor:theme.accent,marginTop:18,paddingHorizontal:28,paddingVertical:10,borderRadius:10},
});
export default AssignmentScreen;
