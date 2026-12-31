import React, { useEffect, useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';
import { Button, ChipRow, Field, Sheet } from './ui';
import DatePicker from './DatePicker';
import { displayDate } from '../utils/dates';
import { subtaskProgress, validateSchedule } from '../utils/scheduling';
import { PRIORITY_LABELS, REPEAT_LABELS } from '../utils/taskUtils';

/** Biểu mẫu thêm/sửa nhiệm vụ. task = null => thêm mới với giá trị mặc định `defaults`. */
export default function TaskEditor({ visible, task, defaults, lists, onClose, onSave, onDelete }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [pickDate, setPickDate] = useState(false);
  const [pickTime, setPickTime] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setError(''); setBusy(false);
    setDraft(task
      ? { ...task, notes: task.notes || '' }
      : { title: '', notes: '', date: defaults.date, listId: defaults.listId, priority: 0, repeat: 0, done: false });
  }, [visible, task, defaults.date, defaults.listId]);

  if (!draft) return null;
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const monthlyMonth = draft.monthKey || draft.date.slice(0, 7);

  const submit = async () => {
    if (busy) return;
    if (!draft.title.trim()) { setError('Vui lòng nhập tên nhiệm vụ'); return; }
    setBusy(true);
    try { validateSchedule(draft.startTime, draft.endTime); await onSave(draft); } catch (e) { setError(e.message); setBusy(false); }
  };

  const subtasks = draft.subtasks || [];
  const progress = subtaskProgress(subtasks);
  const changeSubtask = (id, patch) => set({ subtasks: subtasks.map((item) => item.id === id ? { ...item, ...patch } : item) });
  const timeValue = new Date();
  if (pickTime) {
    const [hour, minute] = (draft[pickTime] || (pickTime === 'startTime' ? '09:00' : '10:00')).split(':').map(Number);
    timeValue.setHours(hour, minute, 0, 0);
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={task ? 'Sửa nhiệm vụ' : 'Thêm nhiệm vụ'}>
      <Field label="Tên nhiệm vụ *" value={draft.title} onChangeText={(v) => set({ title: v })} error={error}
        placeholder="Bạn cần làm gì?" returnKeyType="done" onSubmitEditing={submit} autoFocus={!task} />
      <Field label="Ghi chú" value={draft.notes} onChangeText={(v) => set({ notes: v })} multiline
        placeholder="Ghi chú (tùy chọn)" style={{ minHeight: 70, textAlignVertical: 'top' }} />

      <Text style={s.label}>Danh sách</Text>
      <ChipRow value={draft.listId} onChange={(v) => set({ listId: v })} options={lists.map((l) => ({ value: l.id, label: l.name }))} />

      <Text style={s.label}>Ngày</Text>
      <TouchableOpacity style={s.dateBtn} onPress={() => setPickDate(true)} accessibilityLabel="Chọn ngày">
        <Text style={s.dateText}>▦  {displayDate(draft.date)}</Text>
      </TouchableOpacity>
      <DatePicker visible={pickDate} value={draft.date} onClose={() => setPickDate(false)} onPick={(d) => set(
        draft.monthlyTask && !task?.monthlyTask ? { date: d, monthKey: d.slice(0, 7) } : { date: d }
      )} />

      <Text style={s.label}>Giờ thực hiện</Text>
      <View style={s.row}>
        <Button kind="ghost" label={draft.startTime || 'Giờ bắt đầu'} onPress={() => setPickTime('startTime')} />
        <Button kind="ghost" label={draft.endTime || 'Giờ kết thúc'} onPress={() => setPickTime('endTime')} />
        {(draft.startTime || draft.endTime) && <Button kind="ghost" label="Bỏ giờ" onPress={() => set({ startTime: null, endTime: null })} />}
      </View>
      {pickTime && <DateTimePicker value={timeValue} mode="time" is24Hour onDismiss={() => setPickTime(null)} onValueChange={(_event, date) => {
        const value = [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
        set({ [pickTime]: value });
        setPickTime(null);
      }} />}
      <Button kind="ghost" label={draft.important ? '★ Bỏ đánh dấu quan trọng' : '☆ Đánh dấu quan trọng'}
        onPress={() => set({ important: !draft.important })} />
      <Button kind="ghost" disabled={!!task?.monthlyTask}
        label={draft.monthlyTask ? 'Bỏ nhiệm vụ tháng' : 'Nhiệm vụ tháng'}
        onPress={() => set(draft.monthlyTask
          ? { monthlyTask: false, monthKey: null }
          : { monthlyTask: true, monthKey: draft.date.slice(0, 7), repeat: 0 })} />
      {draft.monthlyTask
        ? <Text style={s.repeatHint}>Áp dụng xuyên suốt tháng {monthlyMonth.slice(5, 7)}/{monthlyMonth.slice(0, 4)}</Text>
        : null}

      <Text style={s.label}>Độ ưu tiên</Text>
      <ChipRow value={draft.priority} onChange={(v) => set({ priority: v })}
        options={PRIORITY_LABELS.map((label, value) => ({ value, label }))} />

      <Text style={s.label}>Lặp lại</Text>
      {draft.monthlyTask ? <Text style={s.repeatHint}>Nhiệm vụ tháng không lặp lại</Text> : (
        <ChipRow value={draft.repeat} onChange={(v) => set({ repeat: v, monthlyTask: false, monthKey: null })}
          options={REPEAT_LABELS.map((label, value) => ({ value, label }))} />
      )}

      <Text style={s.label}>Nhiệm vụ con · {progress.done}/{progress.total} · {progress.percent}%</Text>
      {subtasks.map((item, index) => (
        <View key={item.id} style={s.row}>
          <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: item.done }}
            accessibilityLabel={'Nhiệm vụ con ' + (index + 1)} onPress={() => changeSubtask(item.id, { done: !item.done })}>
            <Text style={s.check}>{item.done ? '☑' : '☐'}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Field value={item.title} placeholder={'Nhiệm vụ con ' + (index + 1)}
              onChangeText={(title) => changeSubtask(item.id, { title })} />
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Xóa nhiệm vụ con ' + (index + 1)}
            onPress={() => set({ subtasks: subtasks.filter((subtask) => subtask.id !== item.id) })}>
            <Text style={s.check}>×</Text>
          </TouchableOpacity>
        </View>
      ))}
      <Button kind="ghost" label="Thêm nhiệm vụ con" onPress={() => set({
        subtasks: [...subtasks, { id: Date.now() + '-' + Math.random(), title: '', done: false }],
      })} />
      <Button label="Lưu nhiệm vụ" onPress={submit} disabled={busy} />
      {task ? <Button label="Chuyển vào thùng rác" kind="danger" onPress={() => onDelete(task)} /> : null}
      <View style={{ height: 8 }} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  check: { fontSize: 25, padding: 10, color: colors.TEAL },
  label: { fontSize: 13, color: colors.TEAL, marginTop: 16, marginBottom: 8, marginLeft: 4 },
  repeatHint: { fontSize: 13, color: colors.MUTED, marginTop: 8, marginLeft: 4 },
  dateBtn: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  dateText: { fontSize: 16, color: colors.INK },
});
