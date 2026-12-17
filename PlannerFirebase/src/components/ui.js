import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { colors } from '../theme';

/* ---------- Toast ---------- */
const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState('');
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  const show = useCallback((text) => {
    setMessage(text);
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(), 2400);
  }, [opacity]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <Animated.View pointerEvents="none" style={[s.toast, { opacity }]} accessibilityLiveRegion="polite">
        <Text style={s.toastText}>{message}</Text>
      </Animated.View>
    </ToastContext.Provider>
  );
}

/* ---------- Bottom sheet ---------- */
export function Sheet({ visible, onClose, title, children, footer }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={s.sheet}>
          {title ? <Text style={s.sheetTitle}>{title}</Text> : null}
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>{children}</ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Danh sách lựa chọn (thay AlertDialog.setItems). options: [{label, onPress, danger?}] */
export function OptionSheet({ visible, onClose, title, options }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {options.map((o) => (
        <TouchableOpacity key={o.label} style={s.option} onPress={() => { onClose(); setTimeout(o.onPress, 250); }}>
          <Text style={[s.optionText, o.danger && { color: colors.DANGER }]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={s.option} onPress={onClose}><Text style={[s.optionText, { color: colors.MUTED }]}>Đóng</Text></TouchableOpacity>
    </Sheet>
  );
}

/* ---------- Form controls ---------- */
export function Button({ label, onPress, kind = 'primary', disabled, style }) {
  const bg = kind === 'primary' ? colors.TEAL : kind === 'danger' ? colors.DANGER : colors.SILVER;
  const fg = kind === 'ghost' ? colors.TEAL : '#fff';
  return (
    <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} activeOpacity={0.8}
      style={[s.button, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }, style]}>
      <Text style={[s.buttonText, { color: fg }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export const Field = React.forwardRef(function Field({ label, error, style, ...props }, ref) {
  return (
    <View style={{ marginTop: 14 }}>
      {label ? <Text style={s.fieldLabel}>{label}</Text> : null}
      <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor="#8A9598"
        style={[s.input, error && { borderColor: colors.DANGER }, style]} {...props} />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
});

export function ChipRow({ options, value, onChange }) {
  return (
    <View style={s.chipRow}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <TouchableOpacity key={String(o.value)} onPress={() => onChange(o.value)} accessibilityRole="button"
            accessibilityState={{ selected: on }} style={[s.chip, on && { backgroundColor: colors.TEAL, borderColor: colors.TEAL }]}>
            <Text style={[s.chipText, on && { color: '#fff' }]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  toast: {
    position: 'absolute', left: 24, right: 24, bottom: 110, alignSelf: 'center', backgroundColor: colors.INK,
    paddingVertical: 12, paddingHorizontal: 18, borderRadius: 16, zIndex: 99, elevation: 20,
  },
  toastText: { color: '#fff', textAlign: 'center', fontSize: 14 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(32,39,41,0.45)' },
  sheet: {
    backgroundColor: colors.PAPER, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20,
    paddingBottom: 28, maxHeight: '88%',
  },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: colors.INK, marginBottom: 6 },
  option: { paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.BORDER },
  optionText: { fontSize: 16, color: colors.INK },
  button: { paddingVertical: 15, borderRadius: 18, alignItems: 'center', marginTop: 18 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  fieldLabel: { fontSize: 13, color: colors.TEAL, marginBottom: 6, marginLeft: 4 },
  input: {
    backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16,
    color: colors.INK, borderWidth: 1, borderColor: 'transparent',
  },
  error: { color: colors.DANGER, fontSize: 12, marginTop: 4, marginLeft: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.BORDER },
  chipText: { fontSize: 14, color: colors.INK },
});
