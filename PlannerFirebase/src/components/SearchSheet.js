import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../theme';
import { Field, Sheet } from './ui';
import { displayDate } from '../utils/dates';
import { searchTasks } from '../utils/taskUtils';

/** Tìm tức thời trên mọi nhiệm vụ (kể cả đã xong) theo tên hoặc ghi chú, không phân biệt hoa thường. */
export default function SearchSheet({ visible, onClose, tasks, listName, onPick }) {
  const [text, setText] = useState('');
  useEffect(() => { if (visible) setText(''); }, [visible]);
  const results = useMemo(() => searchTasks(tasks, text), [tasks, text]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Tìm nhiệm vụ">
      <Field value={text} onChangeText={setText} placeholder="Tìm theo tên hoặc ghi chú" autoFocus />
      {text.trim() && !results.length ? <Text style={s.empty}>Không tìm thấy kết quả</Text> : null}
      {results.map((t) => (
        <TouchableOpacity key={t.id} style={s.item} onPress={() => { onClose(); onPick(t); }}>
          <Text style={[s.title, t.done && { textDecorationLine: 'line-through', color: colors.MUTED }]}>{t.title}</Text>
          <Text style={s.sub}>{displayDate(t.date)} · {listName(t.listId)}</Text>
        </TouchableOpacity>
      ))}
    </Sheet>
  );
}

const s = StyleSheet.create({
  empty: { color: colors.MUTED, marginTop: 16, textAlign: 'center' },
  item: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 10 },
  title: { fontSize: 16, color: colors.INK },
  sub: { fontSize: 12, color: colors.MUTED, marginTop: 4 },
});
