import React from 'react';
import Svg, { Circle, Line, Rect, Path, Text as SvgText } from 'react-native-svg';

export function TimerDial({ size = 108 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="44" fill="#252B2E" />
      <Circle cx="50" cy="50" r="42" fill="none" stroke="#586064" strokeWidth="1" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * Math.PI) / 30 - Math.PI / 2;
        const inner = 44 - (i % 5 === 0 ? 9 : 5);
        return <Line key={i} x1={50 + Math.cos(a) * inner} y1={50 + Math.sin(a) * inner}
          x2={50 + Math.cos(a) * 41} y2={50 + Math.sin(a) * 41}
          stroke={i % 5 === 0 ? '#D5DCD9' : '#526064'} strokeWidth={i % 5 === 0 ? 1.1 : 0.6} />;
      })}
      <Line x1="50" y1="50" x2="35" y2="39" stroke="#fff" strokeWidth="2" />
      <Line x1="50" y1="50" x2="61" y2="28" stroke="#fff" strokeWidth="2" />
      <Line x1="45" y1="56" x2="70" y2="28" stroke="#30B3DA" strokeWidth="1" />
      <Circle cx="50" cy="50" r="2.7" fill="#30B3DA" />
    </Svg>
  );
}

export function EmptyArtwork({ width = 186, height = 142, variant = 'calendar' }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 210 160">
      <Rect x="42" y="15" width="131" height="130" rx="27" fill="#E7EAE6" />
      <Rect x="47" y="19" width="120" height="121" rx="24" fill="#F8F9F6" />
      {variant === 'calendar' ? <>
        <Rect x="66" y="42" width="80" height="77" rx="12" fill="#DCE2DD" />
        <Rect x="69" y="45" width="74" height="71" rx="10" fill="#fff" />
        <Rect x="69" y="45" width="74" height="20" rx="9" fill="#30B3DA" />
        <Rect x="69" y="55" width="74" height="10" fill="#30B3DA" />
        <Line x1="88" y1="39" x2="88" y2="50" stroke="#677477" strokeWidth="3" />
        <Line x1="123" y1="39" x2="123" y2="50" stroke="#677477" strokeWidth="3" />
        {[0, 1].flatMap((row) => [0, 1, 2].map((col) => <Rect key={`${row}-${col}`} x={79 + col * 21} y={75 + row * 19} width="9" height="9" rx="3" fill="#CFD9D6" />))}
        <Rect x="100" y="94" width="9" height="9" rx="3" fill="#30B3DA" />
      </> : <>
        <Circle cx="106" cy="79" r="51" fill="#E4E6E2" stroke="#B7BDB9" strokeWidth="1" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i * Math.PI) / 12 - Math.PI / 2;
          return <Line key={i} x1={106 + Math.cos(a) * 42} y1={79 + Math.sin(a) * 42} x2={106 + Math.cos(a) * 48} y2={79 + Math.sin(a) * 48} stroke="#5C6667" strokeWidth="1" />;
        })}
        <Line x1="106" y1="79" x2="89" y2="67" stroke="#252D30" strokeWidth="2" />
        <Line x1="106" y1="79" x2="119" y2="53" stroke="#252D30" strokeWidth="2" />
        <Rect x="81" y="65" width="50" height="31" rx="10" fill="#fff" />
        <SvgText x="106" y="85" fontSize="13" fontWeight="bold" textAnchor="middle" fill="#267E98">today</SvgText>
      </>}
      <Rect x="13" y="35" width="35" height="35" rx="10" fill="#202729" />
      <Path d="M24 52l5 5 9-11" fill="none" stroke="#30B3DA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x="165" y="96" width="33" height="33" rx="10" fill="#DCE7E8" />
      <Path d="M176 111l5 5 7-10" fill="none" stroke="#267E98" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="181" cy="27" r="3" fill="#30B3DA" /><Circle cx="29" cy="111" r="2" fill="#B8C5C2" />
    </Svg>
  );
}
