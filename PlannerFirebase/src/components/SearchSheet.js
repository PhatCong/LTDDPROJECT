import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../theme';
import { Button, ChipRow, Field, Sheet } from './ui';
import { displayDate } from '../utils/dates';
import DatePicker from './DatePicker';
import { today } from '../utils/dates';
import { filterAndSortTasks, PRIORITY_LABELS } from '../utils/taskUtils';

/** Tìm tức thời trên mọi nhiệm vụ (kể cả đã xong) theo tên hoặc ghi chú, không phân biệt hoa thường. */
export default function SearchSheet({ visible, onClose, tasks, lists, listName, onPick }) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('all');
  const [date, setDate] = useState('');
  const [picking, setPicking] = useState(false);
  const [priority, setPriority] = useState('all');
  const [list, setList] = useState('all');
  const [order, setOrder] = useState('priority');
  useEffect(() => {
    if (visible) { setText(''); setStatus('all'); setDate(''); setPriority('all'); setList('all'); }
  }, [visible]);
  const results = useMemo(() => filterAndSortTasks(tasks, { text, status, date, priority, list, order }),
    [tasks, text, status, date, priority, list, order]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Tìm nhiệm vụ">
      <Field value={text} onChangeText={setText} placeholder="Tìm theo tên hoặc ghi chú" autoFocus />
      <Text style={s.label}>Trạng thái</Text>
      <ChipRow value={status} onChange={setStatus} options={[
        { value: 'all', label: 'Tất cả' }, { value: 'open', label: 'Chưa xong' }, { value: 'done', label: 'Đã xong' },
        { value: 'important', label: 'Quan trọng' },
      ]} />
      <Text style={s.label}>Ưu tiên</Text>
      <ChipRow value={priority} onChange={setPriority}
        options={[{ value: 'all', label: 'Tất cả' }, ...PRIORITY_LABELS.map((label, value) => ({ value, label }))]} />
      <Text style={s.label}>Danh sách</Text>
      <ChipRow value={list} onChange={setList}
        options={[{ value: 'all', label: 'Tất cả' }, ...lists.map((item) => ({ value: item.id, label: item.name }))]} />
      <Text style={s.label}>Sắp xếp</Text>
      <ChipRow value={order} onChange={setOrder} options={[
        { value: 'priority', label: 'Ưu tiên' }, { value: 'title', label: 'Tên' }, { value: 'time', label: 'Thời gian' },
      ]} />
      <Button kind="ghost" label={date ? 'Ngày ' + displayDate(date) : 'Lọc theo ngày'} onPress={() => setPicking(true)} />
      {!!date && <Button kind="ghost" label="Bỏ lọc ngày" onPress={() => setDate('')} />}
      <DatePicker visible={picking} value={date || today()} onClose={() => setPicking(false)} onPick={setDate} />
      {!results.length ? <Text style={s.empty}>Không tìm thấy kết quả</Text> : null}
      {results.map((t) => (
        <TouchableOpacity key={t.id} style={s.item} onPress={() => { onClose(); onPick(t); }}>
          <Text style={[s.title, t.done && { textDecorationLine: 'line-through', color: colors.MUTED }]}>{t.important ? '★ ' : ''}{t.title}</Text>
          <Text style={s.sub}>
            {t.monthlyTask
              ? 'Nhiệm vụ tháng ' + (t.monthKey || t.date.slice(0, 7)).slice(5, 7) + '/' + (t.monthKey || t.date.slice(0, 7)).slice(0, 4)
              : displayDate(t.date)} · {listName(t.listId)}
          </Text>
        </TouchableOpacity>
      ))}
    </Sheet>
  );
}

const s = StyleSheet.create({
  label: { color: colors.TEAL, fontSize: 13, marginTop: 12, marginBottom: 6 },
  empty: { color: colors.MUTED, marginTop: 16, textAlign: 'center' },
  item: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 10 },
  title: { fontSize: 16, color: colors.INK },
  sub: { fontSize: 12, color: colors.MUTED, marginTop: 4 },
});
