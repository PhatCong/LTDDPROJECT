import React, { useEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity } from 'react-native';
import { colors } from '../theme';
import { Button, Sheet } from './ui';

export default function TrashSheet({ visible, onClose, tasks, onChange }) {
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (visible) { setSelected([]); setError(''); }
  }, [visible]);
  const ids = tasks.filter((task) => selected.includes(task.id)).map((task) => task.id);
  const apply = async (remove) => {
    setBusy(true);
    setError('');
    try {
      await onChange(ids, remove);
      setSelected([]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={busy ? undefined : onClose} title="Thùng rác">
      {tasks.length === 0 && <Text>Thùng rác trống.</Text>}
      {tasks.length > 0 && <Button kind="ghost" label={ids.length === tasks.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
        disabled={busy} onPress={() => setSelected(ids.length === tasks.length ? [] : tasks.map((task) => task.id))} />}
      {tasks.map((task) => {
        const checked = selected.includes(task.id);
        return (
          <TouchableOpacity key={task.id} disabled={busy} accessibilityRole="checkbox" accessibilityState={{ checked }}
            onPress={() => setSelected(checked ? selected.filter((id) => id !== task.id) : [...selected, task.id])}
            style={{ padding: 14 }}>
            <Text style={{ color: colors.INK }}>{checked ? '☑' : '☐'} {task.title}</Text>
          </TouchableOpacity>
        );
      })}
      {!!error && <Text style={{ color: colors.DANGER }}>{error}</Text>}
      {tasks.length > 0 && <>
        <Button label="Khôi phục mục đã chọn" disabled={busy || !ids.length} onPress={() => apply(false)} />
        <Button label="Xóa vĩnh viễn" kind="danger" disabled={busy || !ids.length} onPress={() =>
          Alert.alert('Xóa vĩnh viễn?', 'Sẽ xóa ' + ids.length + ' nhiệm vụ. Bạn không thể khôi phục sau đó.', [
            { text: 'Hủy', style: 'cancel' },
            { text: 'Xóa vĩnh viễn', style: 'destructive', onPress: () => apply(true) },
          ])} />
      </>}
    </Sheet>
  );
}
