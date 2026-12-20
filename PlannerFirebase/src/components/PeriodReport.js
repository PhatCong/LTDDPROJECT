import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChipRow } from './ui';
import DatePicker from './DatePicker';
import { colors } from '../theme';
import { displayDate } from '../utils/dates';
import { listBreakdown } from '../utils/stats';
import { PERIODS, periodRange, previousRange, summarizePeriod } from '../utils/reporting';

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
      <Text style={s.legend}>{displayDate(range.start)} – {displayDate(range.end)}</Text>
      {!valid ? <Text style={{ color: colors.DANGER }}>Ngày kết thúc phải từ ngày bắt đầu trở đi.</Text> :
        <>
          <Comparison label="Tạo trong kỳ" current={current.created} previous={previous.created} />
          <Comparison label="Hoàn thành trong kỳ" current={current.completed} previous={previous.completed} />
          <Comparison label="Chưa xong trong số việc tạo trong kỳ" current={current.pending} previous={previous.pending} />
          <Comparison label="Tỷ lệ hoàn thành theo ngày kế hoạch" current={current.progress.percent} previous={previous.progress.percent} suffix="%" />
          <Text style={s.legend}>{current.progress.done}/{current.progress.total} việc theo kế hoạch đã xong</Text>
          {listBreakdown(current.planned, lists).map((list) => (
            <View key={list.listId}>
              <Text style={s.legend}>{list.name} · {list.done}/{list.total} ({list.percent}%)</Text>
              <View style={[s.track, { flex: 0 }]}>
                <View style={[s.bar, { width: list.percent + '%', backgroundColor: colors.TEAL }]} />
              </View>
            </View>
          ))}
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
  metric: { marginTop: 14 },
  title: { color: colors.INK, fontWeight: '600' },
  legend: { color: colors.MUTED, fontSize: 13, marginVertical: 4 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.SILVER, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 4 },
  value: { width: 76, color: colors.INK, textAlign: 'right', fontSize: 12 },
});
