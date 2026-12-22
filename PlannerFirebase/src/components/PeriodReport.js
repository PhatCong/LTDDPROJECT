import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { Button, ChipRow } from './ui';
import DatePicker from './DatePicker';
import { colors } from '../theme';
import { displayDate } from '../utils/dates';
import { listBreakdown } from '../utils/stats';
import { PERIODS, periodRange, previousRange, summarizePeriod } from '../utils/reporting';

const CHART_COLORS = ['#30B3DA', '#227B94', '#C08A2B', '#BD5353', '#6B8E5A', '#8A6FB5'];

function ProgressRing({ percent, color, size = 68, stroke = 7, dark = false }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, percent));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={dark ? '#455154' : '#E8EBE6'} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - progress / 100)} rotation={-90}
          origin={`${size / 2}, ${size / 2}`} />
        <SvgText x={size / 2} y={size / 2 + (dark ? 6 : 4)} fill={dark ? '#fff' : colors.INK}
          fontSize={dark ? 17 : 12} fontWeight="700" textAnchor="middle">
          {progress}%
        </SvgText>
      </Svg>
    </View>
  );
}

function Comparison({ label, current, previous, suffix = '' }) {
  const max = Math.max(current, previous, suffix === '%' ? 100 : 1);
  return (
    <View style={s.metric}>
      <Text style={s.title}>{label}</Text>
      {[current, previous].map((value, i) => (
        <View key={i} style={s.row}>
          <Text style={s.legend}>{i === 0 ? 'Kỳ chọn' : 'Kỳ trước'}</Text>
          <View style={s.track}>
            <View style={[s.bar, { width: (100 * value / max) + '%', backgroundColor: i === 0 ? colors.TEAL : colors.BLUE }]} />
          </View>
          <Text style={s.value}>{value}{suffix}</Text>
        </View>
      ))}
    </View>
  );
}

export default function PeriodReport({ tasks, lists, sessions, sessionsReady, todayKey }) {
  const [period, setPeriod] = useState('week');
  const [anchor, setAnchor] = useState(todayKey);
  const [start, setStart] = useState(todayKey);
  const [end, setEnd] = useState(todayKey);
  const [picker, setPicker] = useState('');
  const isCustom = period === 'custom';
  const range = isCustom ? { start, end } : periodRange(period, anchor);
  const valid = range.start <= range.end;
  const current = valid ? summarizePeriod(tasks, sessions, range, todayKey) : null;
  const previous = valid ? summarizePeriod(tasks, sessions,
    isCustom ? previousRange(range) : periodRange(period, anchor, -1), todayKey) : null;
  const categories = current ? listBreakdown(current.planned, lists) : [];
  const minutes = (value) => Math.round(value / 6000) / 10;

  return (
    <View style={s.card}>
      <Text style={s.heading}>Báo cáo theo thời gian</Text>
      <ChipRow options={PERIODS} value={period} onChange={setPeriod} />
      <View style={s.pickers}>
        {isCustom ? <>
          <Button kind="ghost" label={'Từ ' + displayDate(start)} onPress={() => setPicker('start')} />
          <Button kind="ghost" label={'Đến ' + displayDate(end)} onPress={() => setPicker('end')} />
        </> : <Button kind="ghost" label="Chọn ngày trong kỳ" onPress={() => setPicker('anchor')} />}
      </View>
      <DatePicker visible={!!picker} value={picker === 'start' ? start : picker === 'end' ? end : anchor}
        onClose={() => setPicker('')} onPick={picker === 'start' ? setStart : picker === 'end' ? setEnd : setAnchor} />
      <Text style={s.range}>{displayDate(range.start)} – {displayDate(range.end)}</Text>
      {!valid ? <Text style={{ color: colors.DANGER }}>Ngày kết thúc phải từ ngày bắt đầu trở đi.</Text> :
        <>
          <View style={s.overview}>
            <ProgressRing percent={current.progress.percent} color={colors.BLUE} size={90} stroke={8} dark />
            <View style={s.overviewCopy}>
              <Text style={s.overviewTitle}>Tiến độ kế hoạch</Text>
              <Text style={s.overviewValue}>{current.progress.done}<Text style={s.overviewTotal}> / {current.progress.total}</Text></Text>
              <Text style={s.overviewHint}>nhiệm vụ đã hoàn thành</Text>
            </View>
          </View>

          <View style={s.sectionHeading}>
            <Text style={[s.sectionTitle, s.sectionHeadingTitle]}>Tiến độ theo chủ đề</Text>
            <Text style={s.sectionHint}>{categories.length} chủ đề</Text>
          </View>
          {categories.length ? (
            <View style={s.categoryList}>
              {categories.map((list, index) => {
                const color = CHART_COLORS[index % CHART_COLORS.length];
                return (
                  <View key={list.listId} style={s.categoryRow}>
                    <ProgressRing percent={list.percent} color={color} />
                    <View style={s.categoryCopy}>
                      <Text style={s.categoryName} numberOfLines={1}>{list.name}</Text>
                      <Text style={s.categoryMeta}>{list.done} / {list.total} nhiệm vụ hoàn thành</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : <Text style={s.empty}>Chưa có nhiệm vụ theo kế hoạch trong khoảng thời gian này.</Text>}

          <Text style={s.sectionTitle}>So sánh với kỳ trước</Text>
          <Comparison label="Tạo trong kỳ" current={current.created} previous={previous.created} />
          <Comparison label="Hoàn thành trong kỳ" current={current.completed} previous={previous.completed} />
          <Comparison label="Chưa xong trong số việc tạo trong kỳ" current={current.pending} previous={previous.pending} />
          <Comparison label="Tỷ lệ hoàn thành theo ngày kế hoạch" current={current.progress.percent} previous={previous.progress.percent} suffix="%" />
          <Comparison label="Hoàn thành đúng hạn" current={current.onTime} previous={previous.onTime} />
          <Comparison label="Hoàn thành trễ hạn" current={current.late} previous={previous.late} />
          <Comparison label="Tỷ lệ đúng hạn" current={current.punctuality} previous={previous.punctuality} suffix="%" />
          {!current.onTime && !current.late && <Text style={s.legend}>Chưa có việc hoàn thành có giờ hạn trong kỳ.</Text>}
          {sessionsReady && <>
          <Comparison label="Phiên tập trung hoàn thành" current={current.focusCompleted} previous={previous.focusCompleted} />
          <Comparison label="Phiên tập trung bị hủy" current={current.focusCancelled} previous={previous.focusCancelled} />
          <Comparison label="Thời gian tập trung" current={minutes(current.focusMillis)} previous={minutes(previous.focusMillis)} suffix=" phút" />
          {!current.focusTasks.length && <Text style={s.legend}>Chưa có phiên tập trung hoàn thành trong kỳ.</Text>}
          {current.focusTasks.map((item) => <Text key={item.id} style={s.legend}>{item.title} · {minutes(item.duration)} phút</Text>)}
          </>}
        </>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 14, marginBottom: 16 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.INK, marginBottom: 12 },
  pickers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  range: { color: colors.MUTED, fontSize: 12, marginTop: 12, marginBottom: 4, textAlign: 'center' },
  overview: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.INK, borderRadius: 18, padding: 16, marginTop: 14 },
  overviewCopy: { flex: 1, marginLeft: 16 },
  overviewTitle: { color: '#BDE9F2', fontSize: 13, fontWeight: '600' },
  overviewValue: { color: '#fff', fontSize: 26, fontWeight: '700', marginTop: 2 },
  overviewTotal: { color: '#B9C7C9', fontSize: 17, fontWeight: '500' },
  overviewHint: { color: '#B9C7C9', fontSize: 11, marginTop: 2 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  sectionTitle: { color: colors.INK, fontSize: 15, fontWeight: '700', marginTop: 18, marginBottom: 2 },
  sectionHeadingTitle: { marginTop: 0, marginBottom: 0 },
  sectionHint: { color: colors.MUTED, fontSize: 11 },
  categoryList: { gap: 9, marginBottom: 4 },
  categoryRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F6F2', borderRadius: 16, padding: 10 },
  categoryCopy: { flex: 1, marginLeft: 12 },
  categoryName: { color: colors.INK, fontSize: 14, fontWeight: '600' },
  categoryMeta: { color: colors.MUTED, fontSize: 12, marginTop: 4 },
  empty: { color: colors.MUTED, fontSize: 12, marginTop: 10 },
  metric: { marginTop: 14 },
  title: { color: colors.INK, fontWeight: '600' },
  legend: { color: colors.MUTED, fontSize: 13, marginVertical: 4 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.SILVER, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 4 },
  value: { width: 76, color: colors.INK, textAlign: 'right', fontSize: 12 },
});
