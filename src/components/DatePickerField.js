import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dateKey } from '../services/studentData';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DatePickerField = ({ label, value, onChange, theme }) => {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => {
    const selected = value ? new Date(`${value}T00:00:00`) : new Date();
    return new Date(selected.getFullYear(), selected.getMonth(), 1);
  });
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const selectedDate = value || dateKey();
  const today = dateKey();
  const s = makeStyles(theme);

  return <View style={s.container}>
    <Text style={s.label}>{label}</Text>
    <TouchableOpacity style={s.field} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`${label}: ${selectedDate}. Open calendar`}>
      <Text style={s.fieldText}>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
      <Ionicons name="calendar-outline" size={19} color={theme.accent} />
    </TouchableOpacity>
    {open && <View style={s.calendar}>
      <View style={s.calendarHeader}>
        <TouchableOpacity style={s.monthButton} onPress={() => setMonth(new Date(year, monthIndex - 1, 1))} accessibilityLabel="Previous month"><Ionicons name="chevron-back" size={20} color={theme.textPrimary} /></TouchableOpacity>
        <Text style={s.monthTitle}>{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</Text>
        <TouchableOpacity style={s.monthButton} onPress={() => setMonth(new Date(year, monthIndex + 1, 1))} accessibilityLabel="Next month"><Ionicons name="chevron-forward" size={20} color={theme.textPrimary} /></TouchableOpacity>
      </View>
      <View style={s.grid}>{WEEKDAYS.map((day) => <Text key={day} style={s.weekday}>{day}</Text>)}</View>
      <View style={s.grid}>{cells.map((day, index) => {
        if (!day) return <View key={`blank-${index}`} style={s.dayCell} />;
        const date = dateKey(new Date(year, monthIndex, day));
        const isSelected = date === selectedDate;
        const isToday = date === today;
        return <TouchableOpacity key={date} style={s.dayCell} onPress={() => { onChange(date); setOpen(false); }} accessibilityRole="button" accessibilityLabel={`${day} ${month.toLocaleDateString([], { month: 'long' })}${isToday ? ', today' : ''}`}>
          <View style={[s.dayButton, isSelected && s.selectedDay, isToday && !isSelected && s.today]}><Text style={[s.dayText, isSelected && s.selectedDayText, isToday && !isSelected && s.todayText]}>{day}</Text></View>
        </TouchableOpacity>;
      })}</View>
      <TouchableOpacity style={s.todayButton} onPress={() => { onChange(today); setMonth(new Date()); setOpen(false); }}><Text style={s.todayButtonText}>Use today</Text></TouchableOpacity>
    </View>}
  </View>;
};

const makeStyles = (theme) => StyleSheet.create({
  container: { gap: 7 },
  label: { color: theme.textPrimary, fontSize: 13, fontWeight: '700' },
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46, borderRadius: 10, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.backgroundColor, paddingHorizontal: 13 },
  fieldText: { color: theme.textPrimary, fontSize: 14 },
  calendar: { padding: 12, backgroundColor: theme.backgroundColor, borderRadius: 12, borderWidth: 1, borderColor: theme.border, gap: 8 },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  monthButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  monthTitle: { color: theme.textPrimary, fontWeight: '700', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.2857%', textAlign: 'center', fontSize: 10, fontWeight: '700', color: theme.textMuted, paddingVertical: 5 },
  dayCell: { width: '14.2857%', alignItems: 'center', justifyContent: 'center', paddingVertical: 1 },
  dayButton: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  selectedDay: { backgroundColor: theme.accent },
  today: { borderWidth: 1, borderColor: theme.accent },
  dayText: { fontSize: 12, color: theme.textPrimary },
  selectedDayText: { color: '#FFF', fontWeight: '700' },
  todayText: { color: theme.accent, fontWeight: '700' },
  todayButton: { alignSelf: 'flex-end', paddingHorizontal: 8, paddingVertical: 5 },
  todayButtonText: { color: theme.accent, fontSize: 12, fontWeight: '700' },
});

export default DatePickerField;
