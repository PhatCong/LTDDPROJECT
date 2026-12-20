import React, { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { isFirebaseConfigured } from '../firebase/config';

const WatchArtwork = ({ width, height }) => (
  <Svg width={width} height={height} viewBox="0 0 227 447">
    <Rect x="43" y="80" width="143" height="284" rx="9" fill="#8A8C87" />
    <Rect x="46" y="83" width="137" height="278" rx="8" fill="#D1D2CD" />
    {Array.from({ length: 12 }, (_, i) => {
      const y = 86 + i * 24.6;
      return <React.Fragment key={i}>
        <Line x1="114" y1="221" x2="46" y2={y} stroke="#AAAAA5" strokeWidth="0.65" />
        <Line x1="114" y1="221" x2="183" y2={y} stroke="#AAAAA5" strokeWidth="0.65" />
      </React.Fragment>;
    })}
    <Line x1="114" y1="83" x2="114" y2="361" stroke="#777974" strokeWidth="0.8" />
    <Line x1="45" y1="222" x2="184" y2="222" stroke="#777974" strokeWidth="0.8" />
    {[0, 1, 2, 3].flatMap((i) => [45, 184].map((x) => <Circle key={`${i}-${x}`} cx={x} cy={83 + i * 69.5} r="2.5" fill="#000" />))}
    <Circle cx="114" cy="82" r="2.5" fill="#000" /><Circle cx="114" cy="362" r="2.5" fill="#000" />
    {['10', '11', '12a', '1', '2'].map((v, i) => <SvgText key={`u${v}`} x={63 + i * 25.5} y="101" fontSize="10" textAnchor="middle" fill="#000">{v}</SvgText>)}
    {['2', '1', '12p', '11', '10'].map((v, i) => <SvgText key={`l${v}`} x={63 + i * 25.5} y="352" fontSize="10" textAnchor="middle" fill="#000">{v}</SvgText>)}
    {['9', '8', '7', '6', '5', '4', '3'].map((v, i) => <React.Fragment key={`s${i}`}>
      <SvgText x="58" y={126 + i * 33} fontSize="10" textAnchor="middle" fill="#000">{v}</SvgText>
      <SvgText x="171" y={126 + i * 33} fontSize="10" textAnchor="middle" fill="#000">{['3', '4', '5', '6', '7', '8', '9'][i]}</SvgText>
    </React.Fragment>)}
    <Rect x="1" y="74" width="40" height="41" rx="5" fill="#050605" />
    <SvgText x="21" y="102" fontSize="22" textAnchor="middle" fill="#fff">iDB</SvgText>
    <Rect x="50" y="39" width="40" height="41" rx="5" fill="#050605" />
    <Rect x="139" y="39" width="40" height="41" rx="5" fill="#050605" />
    <SvgText x="159" y="63" fontSize="8" textAnchor="middle" fill="#fff">9:53pm</SvgText>
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6 - Math.PI / 2;
      return <Line key={`tick${i}`} x1={70 + Math.cos(a) * 13} y1={59 + Math.sin(a) * 13} x2={70 + Math.cos(a) * 15} y2={59 + Math.sin(a) * 15} stroke="#fff" strokeWidth="0.7" />;
    })}
    <Line x1="70" y1="59" x2="70" y2="48" stroke="#fff" strokeWidth="0.8" /><Line x1="70" y1="59" x2="64" y2="54" stroke="#ddd" strokeWidth="0.8" />
    <Rect x="187" y="74" width="40" height="41" rx="5" fill="#28352A" />
    {Array.from({ length: 18 }, (_, i) => {
      const x = 192 + (i * 17 % 29), y = 81 + (i * 11 % 27);
      return <React.Fragment key={`leaf${i}`}><Line x1="206" y1="111" x2={x} y2={y} stroke="#69836B" strokeWidth="0.7" /><Circle cx={x} cy={y} r="2.2" fill={i % 3 === 0 ? '#B9A5B8' : '#607E67'} /></React.Fragment>;
    })}
    <Rect x="1" y="159" width="40" height="41" rx="5" fill="#050605" />
    <SvgText x="33" y="169" fontSize="6" textAnchor="middle" fill="#fff">17°</SvgText>
    {['Cloudy', 'Sunrise 06:01', 'Sunset 17:25', 'Humidity 76%', 'Wind 3 km/h'].map((v, i) => <SvgText key={v} x="20" y={174 + i * 5} fontSize="3.5" textAnchor="middle" fill="#ddd">{v}</SvgText>)}
    <Rect x="187" y="159" width="40" height="41" rx="5" fill="#050605" />
    <Rect x="1" y="245" width="40" height="41" rx="5" fill="#050605" />
    <Rect x="9" y="259" width="23" height="13" rx="1" fill="#fff" /><Rect x="11" y="261" width="18" height="9" fill="#858A85" />
    <Line x1="33" y1="263" x2="33" y2="268" stroke="#fff" strokeWidth="1" />
    <Rect x="187" y="245" width="40" height="41" rx="5" fill="#050605" />
    <SvgText x="216" y="252" fontSize="4" textAnchor="middle" fill="#fff">FRI 11</SvgText>
    <Path d={Array.from({ length: 35 }, (_, i) => `${i ? 'L' : 'M'} ${190 + i} ${277 - Math.exp(-(((i - 15) / 7) ** 2)) * 20}`).join(' ')} fill="none" stroke="#B1B6B1" strokeWidth="0.65" />
    <Line x1="190" y1="266" x2="224" y2="266" stroke="#666" strokeWidth="0.5" />
    <Rect x="1" y="331" width="40" height="41" rx="5" fill="#050605" />
    <Circle cx="21" cy="350" r="14" fill="none" stroke="#858A85" />
    <SvgText x="21" y="351" fontSize="11" textAnchor="middle" fill="#fff">0</SvgText>
    <SvgText x="21" y="358" fontSize="5" textAnchor="middle" fill="#fff">0.0 km</SvgText>
    <SvgText x="21" y="366" fontSize="9" textAnchor="middle" fill="#fff">↟</SvgText>
    <Rect x="187" y="331" width="40" height="41" rx="5" fill="#050605" />
    <Rect x="50" y="366" width="40" height="41" rx="5" fill="#050605" />
    <SvgText x="70" y="382" fontSize="16" textAnchor="middle" fill="#fff">↟</SvgText>
    <SvgText x="70" y="397" fontSize="10" textAnchor="middle" fill="#fff">0.0 km</SvgText>
    <Rect x="139" y="366" width="40" height="41" rx="5" fill="#050605" />
    <SvgText x="159" y="397" fontSize="14" textAnchor="middle" fill="#fff">· · ·</SvgText>
    <Rect x="76" y="185" width="76" height="76" rx="13" fill="#EAECE9" />
    <Rect x="80" y="189" width="68" height="50" rx="9" fill="#D6D8D5" />
  </Svg>
);

export default function WelcomeScreen({ initialName, onContinue }) {
  const [name, setName] = useState(initialName || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = Math.max(0.1, Math.min((width - 24) / 227, (height - insets.top - insets.bottom - 24) / 447));
  const artWidth = 227 * scale, artHeight = 447 * scale;

  const go = async () => {
    const clean = name.trim();
    if (!clean) { setError('Vui lòng nhập tên của bạn'); input.current?.focus(); return; }
    setError(''); setBusy(true);
    try { await onContinue(clean); }
    catch (e) { setError(e.message || 'Không kết nối được Firebase'); setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ width: artWidth, height: artHeight }}>
        <WatchArtwork width={artWidth} height={artHeight} />
        <TextInput ref={input} value={name} onChangeText={(v) => { setName(v); setError(''); }}
          style={[s.input, { left: 82.5 * scale, top: 193 * scale, width: 62 * scale, height: 43 * scale, fontSize: 10 * scale, borderRadius: 7 * scale }]}
          placeholder="Tên của bạn" placeholderTextColor="#707070" accessibilityLabel="Tên của bạn"
          autoCapitalize="words" returnKeyType="done" selectTextOnFocus onSubmitEditing={go} />
        <Text style={[s.welcome, { left: 66.5 * scale, top: 239 * scale, width: 94 * scale, height: 22 * scale, fontSize: 12 * scale }]}>Chào bạn!</Text>
        <TouchableOpacity style={[s.next, { left: 73.5 * scale, top: 278 * scale, width: 80 * scale, height: 30 * scale, borderRadius: 10 * scale }]}
          onPress={go} disabled={busy} accessibilityRole="button">
          {busy ? <ActivityIndicator color={colors.BLUE} /> : <Text style={[s.nextText, { fontSize: 11 * scale }]}>Tiếp theo</Text>}
        </TouchableOpacity>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
      {!isFirebaseConfigured ? <Text style={s.warn}>Chưa cấu hình Firebase: hãy điền thông tin vào src/firebase/config.js</Text> : null}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 12 },
  input: { position: 'absolute', paddingHorizontal: 4, paddingVertical: 0, backgroundColor: '#fff', textAlign: 'center', color: '#000' },
  welcome: { position: 'absolute', color: colors.BLUE, fontWeight: '700', textAlign: 'center', textAlignVertical: 'center' },
  next: { position: 'absolute', backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center', elevation: 1 },
  nextText: { color: colors.BLUE, fontWeight: '700' },
  error: { position: 'absolute', bottom: 52, color: colors.DANGER, textAlign: 'center', paddingHorizontal: 18 },
  warn: { position: 'absolute', bottom: 18, color: colors.WARN, textAlign: 'center', fontSize: 12, paddingHorizontal: 18 },
});
