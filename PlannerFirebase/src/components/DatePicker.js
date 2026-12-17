import React from 'react';
import { Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { dateKey, parseDate } from '../utils/dates';

/** Hộp chọn ngày hệ thống. Chỉ hiện khi visible; onPick nhận chuỗi yyyy-MM-dd. */
export default function DatePicker({ visible, value, onPick, onClose }) {
  if (!visible) return null;
  return (
    <DateTimePicker
      value={parseDate(value)}
      mode="date"
      display={Platform.OS === 'ios' ? 'inline' : 'default'}
      onChange={(event, picked) => {
        onClose();
        if (event.type !== 'dismissed' && picked) onPick(dateKey(picked));
      }}
    />
  );
}
