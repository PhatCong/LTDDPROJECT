import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { displayDate } from '../utils/dates';
import { REPEAT_LABELS } from '../utils/taskUtils';

export default function TaskCard({ task, listName, onToggle, onEdit, onDelete, onUnarchive }) {
  const color = task.priority === 2 ? colors.DANGER : task.priority === 1 ? colors.WARN : colors.TEAL;
  const detail =
    (task.priority === 2 ? 'Ưu tiên cao · ' : task.priority === 1 ? 'Ưu tiên vừa · ' : '') +
    displayDate(task.date) + ' · ' + listName +
    (task.repeat ? ' · ' + REPEAT_LABELS[task.repeat] : '') +
    (task.archived ? ' · Đã lưu trữ' : '');
  return (
    <View style={s.card}>
      <TouchableOpacity onPress={() => onToggle(task, !task.done)} accessibilityLabel={`Hoàn thành ${task.title}`}
        accessibilityRole="checkbox" accessibilityState={{ checked: task.done }} style={s.checkWrap}>
        <View style={[s.circle, { borderColor: color }, task.done && { backgroundColor: color }]}>
          {task.done ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
        </View>
      </TouchableOpacity>
      <TouchableOpacity style={s.body} onPress={() => onEdit(task)} onLongPress={() => onDelete(task)} activeOpacity={0.7}>
        <Text style={[s.title, task.done && s.done]}>{task.title}</Text>
        <Text style={[s.detail, { color: task.done ? colors.MUTED : color }]}>{detail}</Text>
        {task.notes ? <Text numberOfLines={2} style={s.notes}>{task.notes}</Text> : null}
        {task.archived && onUnarchive ? (
          <TouchableOpacity onPress={() => onUnarchive(task)} accessibilityRole="button" accessibilityLabel={`Bỏ lưu trữ ${task.title}`}
            style={s.unarchive} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={s.unarchiveText}>Bỏ lưu trữ</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20, paddingVertical: 10, paddingHorizontal: 6, marginBottom: 10 },
  checkWrap: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, paddingVertical: 4, paddingRight: 8 },
  title: { fontSize: 17, color: colors.INK },
  done: { color: colors.MUTED, textDecorationLine: 'line-through' },
  detail: { fontSize: 12, marginTop: 5 },
  notes: { fontSize: 13, color: colors.MUTED, marginTop: 3 },
  unarchive: { alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.SELECTED },
  unarchiveText: { fontSize: 12, color: colors.TEAL, fontWeight: '600' },
});
