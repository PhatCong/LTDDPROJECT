import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Button, Field, OptionSheet, Sheet } from './ui';

/** Thêm / đổi tên danh sách. list = null => thêm mới. onSubmit ném lỗi nếu tên trống hoặc trùng. */
export function ListEditor({ visible, list, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (visible) { setName(list ? list.name : ''); setError(''); } }, [visible, list]);
  const save = async () => {
    try { await onSubmit(name); onClose(); } catch (e) { setError(e.message); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={list ? 'Đổi tên danh sách' : 'Thêm danh sách'}>
      <Field label="Tên danh sách" value={name} onChangeText={setName} error={error} autoFocus
        returnKeyType="done" onSubmitEditing={save} />
      <Button label="Lưu" onPress={save} />
      <Button label="Hủy" kind="ghost" onPress={onClose} style={{ marginTop: 8 }} />
    </Sheet>
  );
}

/** Quản lý danh sách: chọn một danh sách (trừ Hộp thư đến) rồi Đổi tên hoặc Xóa. */
export function ManageLists({ visible, onClose, lists, onRename, onDelete }) {
  const [picked, setPicked] = useState(null);
  const editable = lists.filter((l) => l.id !== 'inbox');
  const confirmDelete = (list) =>
    Alert.alert(`Xóa ${list.name}?`, 'Các nhiệm vụ sẽ được chuyển về Hộp thư đến.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => onDelete(list) },
    ]);
  return (
    <>
      <OptionSheet visible={visible} onClose={onClose} title="Quản lý danh sách"
        options={editable.map((l) => ({ label: l.name, onPress: () => setPicked(l) }))} />
      <OptionSheet visible={!!picked} onClose={() => setPicked(null)} title={picked ? picked.name : ''}
        options={picked ? [
          { label: 'Đổi tên', onPress: () => onRename(picked) },
          { label: 'Xóa danh sách', danger: true, onPress: () => confirmDelete(picked) },
        ] : []} />
    </>
  );
}
