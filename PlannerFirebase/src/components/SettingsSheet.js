import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors } from '../theme';
import { Button, ChipRow, Sheet } from './ui';

/** Cài đặt hiển thị: Lưu để áp dụng, Hủy để bỏ chỉnh sửa. */
export default function SettingsSheet({ visible, onClose, username, settings, onSave, onSwitchUser }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(settings);
  useEffect(() => { if (visible) { setDraft(settings); setError(''); } }, [visible, settings]);
  const row = (label, key, invert) => (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Switch value={invert ? !draft[key] : draft[key]} trackColor={{ true: colors.TEAL }}
        onValueChange={(v) => setDraft({ ...draft, [key]: invert ? !v : v })} />
    </View>
  );
  const save = async () => {
    setBusy(true); setError('');
    try { await onSave(draft); onClose(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Cài đặt">
      <Text style={s.account}>Người dùng: {username}</Text>
      {row('Hiện việc đã hoàn thành', 'showCompleted')}
      <Text style={s.label}>Sắp xếp nhiệm vụ</Text>
      <ChipRow value={draft.taskOrder || (draft.sortByTitle ? 'title' : 'priority')}
        options={[{ value: 'priority', label: 'Ưu tiên' }, { value: 'title', label: 'Tên' }, { value: 'time', label: 'Thời gian' }]}
        onChange={(taskOrder) => setDraft({ ...draft, taskOrder, sortByTitle: taskOrder === 'title' })} />
      {row('Hiện gợi ý ở trang Hôm nay', 'hideTip', true)}
      {row('Nhắc khi bắt đầu nhiệm vụ', 'remindStart')}
      {row('Nhắc trước giờ hết hạn', 'remindDeadline')}
      {draft.remindDeadline && <>
        <Text style={s.label}>Nhắc trước</Text>
        <ChipRow options={[5, 10, 15, 30, 60].map((value) => ({ value, label: value + ' phút' }))}
          value={draft.reminderMinutes} onChange={(reminderMinutes) => setDraft({ ...draft, reminderMinutes })} />
      </>}
      {row('Nhắc khi Pomodoro kết thúc', 'remindPomodoro')}
      {!!error && <Text style={{ color: colors.DANGER }}>{error}</Text>}
      <Button label="Lưu" disabled={busy} onPress={save} />
      <Button label="Hủy" kind="ghost" onPress={onClose} style={{ marginTop: 8 }} />
      <Button label="Đổi người dùng" kind="ghost" onPress={() => { onClose(); onSwitchUser(); }} style={{ marginTop: 8 }} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  account: { fontSize: 15, color: colors.INK, fontWeight: '600', marginVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  label: { fontSize: 16, color: colors.INK, flex: 1, paddingRight: 12 },
});
