import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors } from '../theme';
import { Button, Sheet } from './ui';

/** Cài đặt hiển thị: Lưu để áp dụng, Hủy để bỏ chỉnh sửa. */
export default function SettingsSheet({ visible, onClose, username, settings, onSave, onSwitchUser }) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => { if (visible) setDraft(settings); }, [visible, settings]);
  const row = (label, key, invert) => (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Switch value={invert ? !draft[key] : draft[key]} trackColor={{ true: colors.TEAL }}
        onValueChange={(v) => setDraft({ ...draft, [key]: invert ? !v : v })} />
    </View>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title="Cài đặt">
      <Text style={s.account}>Người dùng: {username}</Text>
      {row('Hiện việc đã hoàn thành', 'showCompleted')}
      {row('Sắp xếp theo tên', 'sortByTitle')}
      {row('Hiện gợi ý ở trang Hôm nay', 'hideTip', true)}
      <Button label="Lưu" onPress={() => { onSave(draft); onClose(); }} />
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
