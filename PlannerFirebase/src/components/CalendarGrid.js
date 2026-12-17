import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';
import { buildCalendar, today } from '../utils/dates';

const WEEKDAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];

export default function CalendarGrid({ month, selectedDate, weekOnly, openDates, onSelect, onPrev, onNext }) {
  const rows = buildCalendar(month, selectedDate, weekOnly);
  const todayKey = today();
  return (
    <View style={s.box}>
      <View style={s.nav}>
        <TouchableOpacity onPress={onPrev} style={s.arrow} accessibilityLabel="Tháng trước"><Text style={s.arrowText}>‹</Text></TouchableOpacity>
        <Text style={s.year}>{month.getFullYear()}</Text>
        <TouchableOpacity onPress={onNext} style={s.arrow} accessibilityLabel="Tháng sau"><Text style={s.arrowText}>›</Text></TouchableOpacity>
      </View>
      <View style={s.row}>
        {WEEKDAYS.map((w) => <Text key={w} style={s.weekday}>{w}</Text>)}
      </View>
      {rows.map((row, i) => (
        <View key={i} style={s.row}>
          {row.map((cell) => {
            const selected = cell.key === selectedDate;
            const isToday = cell.key === todayKey;
            return (
              <TouchableOpacity key={cell.key} style={s.cellWrap} onPress={() => onSelect(cell.key)}>
                <View style={[s.cell, selected && { backgroundColor: colors.TEAL }]}>
                  <Text style={[s.day, !cell.inMonth && { color: '#9AA5A4' }, !selected && isToday && { color: colors.BLUE }, selected && { color: '#fff' }]}>{cell.day}</Text>
                </View>
                <View style={[s.dot, openDates.has(cell.key) && { backgroundColor: selected ? colors.TEAL : colors.BLUE }]} />
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: colors.SILVER, borderRadius: 24, borderWidth: 1, borderColor: colors.BORDER, padding: 8, marginBottom: 10 },
  nav: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 44, height: 32, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: colors.TEAL },
  year: { flex: 1, textAlign: 'center', fontSize: 12, color: colors.MUTED },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, color: colors.MUTED, height: 28, lineHeight: 28 },
  cellWrap: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  cell: { width: 35, height: 35, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  day: { fontSize: 17, color: colors.INK },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 1, backgroundColor: 'transparent' },
});
