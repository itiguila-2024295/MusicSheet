import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View, useWindowDimensions, type TextStyle } from 'react-native';
import type { ParsedChordLine } from '@/domain/music/types';
import { chordFlowGroups, layoutChordFlow, type FlowGroup } from '@/domain/music/chord-flow';
import { useAppStore } from '@/state/app-store';
import { textMetricsCache, textMetricsKey, type TextMetrics } from './text-metrics-cache';

export const ChordLine = memo(function ChordLine({ line, isStageMode = false, zoom = 1 }: { line: ParsedChordLine; isStageMode?: boolean; zoom?: number }) {
  const { fontScale } = useWindowDimensions();
  const showBeats = useAppStore((state) => state.showBeats);
  const [width, setWidth] = useState(0);
  const groups = useMemo(() => chordFlowGroups(line.segments, showBeats), [line, showBeats]);
  if (line.type === 'section') return <Text style={{ fontSize: (isStageMode ? 15 : 12) * zoom }} className="mb-[6px] mt-3 font-figtree-semibold text-mute">{line.repeatDepth ? '│ ' : ''}{line.sectionTitle}</Text>;
  const lyricStyle: TextStyle = { fontSize: (isStageMode ? 21 : 15) * zoom, lineHeight: (isStageMode ? 27.3 : 20.25) * zoom, includeFontPadding: false };
  const chordStyle: TextStyle = { fontSize: (isStageMode ? 19 : 13) * zoom, lineHeight: (isStageMode ? 26 : 18) * zoom, includeFontPadding: false };
  return <View style={line.repeatDepth ? { borderLeftWidth: 2, borderLeftColor: '#D8C9A3', paddingLeft: 8 } : undefined} className={isStageMode ? 'mb-[14px]' : 'mb-2'}>
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <MeasuredFlow key={JSON.stringify([groups, width, fontScale, zoom, isStageMode])} groups={groups} width={width} fontScale={fontScale} lyricStyle={lyricStyle} chordStyle={chordStyle} />}
    </View>
  </View>;
});
function MeasuredFlow({ groups, width, fontScale, lyricStyle, chordStyle }: { groups: FlowGroup[]; width: number; fontScale: number; lyricStyle: TextStyle; chordStyle: TextStyle }) {
  const texts = useMemo(() => {
    const unique = new Map<string, { text: string; chord: boolean }>();
    groups.forEach((group) => group.parts.forEach((part) => {
      if (part.lyric) unique.set(`l${part.lyric}`, { text: part.lyric, chord: false });
      if (part.label) unique.set(`c${part.label}`, { text: part.label, chord: true });
    }));
    return [...unique.entries()];
  }, [groups]);
  const cacheKey = (text: string, chord: boolean) => textMetricsKey({ width, fontScale, fontSize: Number((chord ? chordStyle : lyricStyle).fontSize), lineHeight: Number((chord ? chordStyle : lyricStyle).lineHeight), chord }, text);
  const [sizes, setSizes] = useState<Record<string, TextMetrics>>(() => Object.fromEntries(texts.flatMap(([id, item]) => {
    const cached = textMetricsCache.get(cacheKey(item.text, item.chord));
    return cached ? [[id, cached]] : [];
  })));
  const pending = useRef<Record<string, TextMetrics>>({});
  const scheduled = useRef<number | null>(null);
  const active = useRef(true);
  const commitMeasurements = useCallback(() => {
    scheduled.current = null;
    const batch = pending.current; pending.current = {};
    if (active.current) setSizes((previous) => ({ ...previous, ...batch }));
  }, []);
  useEffect(() => {
    active.current = true;
    if (Object.keys(pending.current).length && scheduled.current === null) scheduled.current = requestAnimationFrame(commitMeasurements);
    return () => {
      active.current = false;
      if (scheduled.current !== null) cancelAnimationFrame(scheduled.current);
      scheduled.current = null;
    };
  }, [commitMeasurements]);
  const size = (text: string, chord: boolean): TextMetrics => sizes[`${chord ? 'c' : 'l'}${text}`] ?? { width: 0, height: 0 };
  const ready = texts.every(([id]) => sizes[id]);
  const rows = ready ? layoutChordFlow(groups, (text, chord) => size(text, chord).width, width, 4) : [];
  return <View accessible accessibilityLabel={groups.flatMap((group) => group.parts.map((part) => `${part.label ? `${part.label}, ` : ''}${part.lyric}`)).join('')}>
    {!ready && <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', width, height: 0, overflow: 'hidden', opacity: 0 }}>
      {texts.filter(([id]) => !sizes[id]).map(([id, item]) => <Text key={id} style={{ ...(item.chord ? chordStyle : lyricStyle), width }} className={item.chord ? 'font-figtree-semibold' : 'font-figtree'} onTextLayout={(event) => {
        if (!active.current) return;
        const lines = event.nativeEvent.lines;
        if (!lines.length) return;
        const measured = { width: Math.min(width, Math.max(0, ...lines.map((row) => row.width)) + (item.chord ? 0.5 : 0)), height: Math.max(lines.length * Number((item.chord ? chordStyle : lyricStyle).lineHeight) * fontScale, ...lines.map((row) => row.y + row.height)) };
        textMetricsCache.set(cacheKey(item.text, item.chord), measured);
        pending.current[id] = measured;
        if (scheduled.current === null) scheduled.current = requestAnimationFrame(commitMeasurements);
      }}>{item.text}</Text>)}
    </View>}
    {ready ? rows.map((row, index) => {
      const chordHeight = Math.max(0, ...row.cells.map((cell) => size(cell.label, true).height));
      const lyricHeight = Math.max(Number(lyricStyle.lineHeight) * fontScale, ...row.cells.map((cell) => size(cell.lyric, false).height));
      return <View key={index} style={{ height: chordHeight + lyricHeight }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {row.cells.map((cell, cellIndex) => <View key={cellIndex} style={{ position: 'absolute', left: cell.x, top: 0 }}>
          {!!cell.label && <Text style={{ ...chordStyle, width: Math.min(width - cell.x, cell.labelWidth + 0.5) }} className="font-figtree-semibold text-acc">{cell.label}</Text>}
          {!!cell.lyric && <Text style={{ ...lyricStyle, position: 'absolute', top: chordHeight, width: Math.min(width - cell.x, cell.lyricWidth + 0.5) }} className="font-figtree text-ink">{cell.lyric}</Text>}
        </View>)}
      </View>;
    }) : <Text style={lyricStyle} className="font-figtree text-ink">{groups.flatMap((group) => group.parts.map((part) => part.lyric)).join('') || ' '}</Text>}
  </View>;
}
