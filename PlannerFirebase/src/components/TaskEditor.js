import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';
import { Button, ChipRow, Field, Sheet } from './ui';
import DatePicker from './DatePicker';
import { displayDate } from '../utils/dates';
import { PRIORITY_LABELS, REPEAT_LABELS } from '../utils/taskUtils';

/** Biểu mẫu thêm/sửa nhiệm vụ. task = null => thêm mới với giá trị mặc định `defaults`. */
export default function TaskEditor({ visible, task, defaults, lists, onClose, onSave, onDelete }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [pickDate, setPickDate] = useState(false);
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

  const submit = async () => {
    if (!draft.title.trim()) { setError('Vui lòng nhập tên nhiệm vụ'); return; }
    setBusy(true);
    try { await onSave(draft); } catch (e) { setError(e.message); setBusy(false); }
  };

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
      <DatePicker visible={pickDate} value={draft.date} onClose={() => setPickDate(false)} onPick={(d) => set({ date: d })} />

      <Text style={s.label}>Độ ưu tiên</Text>
      <ChipRow value={draft.priority} onChange={(v) => set({ priority: v })}
        options={PRIORITY_LABELS.map((label, value) => ({ value, label }))} />

      <Text style={s.label}>Lặp lại</Text>
      <ChipRow value={draft.repeat} onChange={(v) => set({ repeat: v })}
        options={REPEAT_LABELS.map((label, value) => ({ value, label }))} />

      <Button label="Lưu nhiệm vụ" onPress={submit} disabled={busy} />
      {task ? <Button label="Xóa nhiệm vụ" kind="danger" onPress={() => onDelete(task)} /> : null}
      <View style={{ height: 8 }} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, color: colors.TEAL, marginTop: 16, marginBottom: 8, marginLeft: 4 },
  dateBtn: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  dateText: { fontSize: 16, color: colors.INK },
});
