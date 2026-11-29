import { useMemo, useState } from 'react';
import { Text, View, useWindowDimensions, type TextStyle } from 'react-native';
import type { ParsedChordLine } from '@/domain/music/types';
import { lyricContent, mapNativeRows, anchorRow, stackChordLabels, type LyricRow } from '@/domain/music/lyric-layout';
import { useAppStore } from '@/state/app-store';

export function ChordLine({ line, isStageMode = false, zoom = 1 }: { line: ParsedChordLine; isStageMode?: boolean; zoom?: number }) {
  const { fontScale } = useWindowDimensions();
  const showBeats = useAppStore((state) => state.showBeats);
  if (line.type === 'section') return <Text style={{ fontSize: (isStageMode ? 15 : 12) * zoom }} className="mb-[6px] mt-3 font-figtree-semibold text-mute">{line.repeatDepth ? '│ ' : ''}{line.sectionTitle}</Text>;
  return <LyricLine line={line} stage={isStageMode} zoom={zoom} fontScale={fontScale} showBeats={showBeats} />;
}
function LyricLine({ line, stage, zoom, fontScale, showBeats }: { line: Extract<ParsedChordLine, { type: 'lyric' }>; stage: boolean; zoom: number; fontScale: number; showBeats: boolean }) {
  const [width, setWidth] = useState(0);
  const content = useMemo(() => lyricContent(line.segments, showBeats), [line, showBeats]);
  const lyricStyle: TextStyle = { fontSize: (stage ? 21 : 15) * zoom, lineHeight: (stage ? 27.3 : 20.25) * zoom, includeFontPadding: false };
  const chordStyle: TextStyle = { fontSize: (stage ? 19 : 13) * zoom, lineHeight: (stage ? 26 : 18) * zoom, includeFontPadding: false };
  const key = JSON.stringify([content, width, zoom, fontScale, stage]);
  return <View style={line.repeatDepth ? { borderLeftWidth: 2, borderLeftColor: '#D8C9A3', paddingLeft: 8 } : undefined} className={stage ? 'mb-[14px]' : 'mb-2'}>
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {!content.text.trim() && content.anchors.length ? <View className="flex-row flex-wrap gap-x-3 gap-y-1">{content.anchors.map((anchor, index) => <Text key={index} style={chordStyle} className="max-w-full font-figtree-semibold text-acc">{anchor.label}</Text>)}</View> :
        width > 0 ? <MeasuredLine key={key} content={content} width={width} fontScale={fontScale} lyricStyle={lyricStyle} chordStyle={chordStyle} /> :
          <Text style={lyricStyle} className="font-figtree text-ink">{content.text || ' '}</Text>}
    </View>
  </View>;
}
interface NativeRow extends LyricRow { height: number }
function MeasuredLine({ content, width, fontScale, lyricStyle, chordStyle }: { content: ReturnType<typeof lyricContent>; width: number; fontScale: number; lyricStyle: TextStyle; chordStyle: TextStyle }) {
  const [rows, setRows] = useState<NativeRow[] | null>(null);
  const [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
  const measure = (id: string, value: Partial<{ width: number; height: number }>) => setSizes((previous) => {
    const old = previous[id]; const next = { width: old?.width ?? 0, height: old?.height ?? 0, ...value };
    return old && Math.abs(old.width - next.width) < 0.1 && Math.abs(old.height - next.height) < 0.1 ? previous : { ...previous, [id]: next };
  });
  const ready = rows && content.anchors.every((anchor, index) => (sizes[`label-${index}`]?.width ?? 0) > 0 && (sizes[`label-${index}`]?.height ?? 0) > 0 && (anchor.offset <= rows[anchorRow(rows, anchor.offset)]!.start || sizes[`prefix-${index}`]));
  return <View>
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', width, height: 0, overflow: 'hidden', opacity: 0 }}>
      <Text style={{ ...lyricStyle, width }} className="font-figtree" onTextLayout={(event) => {
        try {
          const mapped = mapNativeRows(content.text, event.nativeEvent.lines.map((row) => row.text));
          const next = mapped.map((row, index) => ({ ...row, height: event.nativeEvent.lines[index]?.height ?? Number(lyricStyle.lineHeight) }));
          setRows((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
        } catch { /* A stale native layout is ignored; the original lyric remains visible. */ }
      }}>{content.text || ' '}</Text>
      {content.anchors.map((anchor, index) => <View key={index} style={{ alignItems: 'flex-start', width }}>
        <Text style={{ ...chordStyle, maxWidth: width }} className="font-figtree-semibold" onLayout={(event) => measure(`label-${index}`, { width: event.nativeEvent.layout.width })}
          onTextLayout={(event) => measure(`label-${index}`, { height: Math.max(event.nativeEvent.lines.length * Number(chordStyle.lineHeight) * fontScale, ...event.nativeEvent.lines.map((line) => line.y + line.height)) })}>{anchor.label}</Text>
        {rows && anchor.offset > rows[anchorRow(rows, anchor.offset)]!.start && <Text style={lyricStyle} className="font-figtree" onLayout={(event) => measure(`prefix-${index}`, { width: event.nativeEvent.layout.width })}>{content.text.slice(rows[anchorRow(rows, anchor.offset)]!.start, anchor.offset)}</Text>}
      </View>)}
    </View>
    {ready && rows ? rows.map((row, rowIndex) => {
      const labels = content.anchors.flatMap((anchor, index) => anchorRow(rows, anchor.offset) === rowIndex ? [{ label: anchor.label,
        x: anchor.offset <= row.start ? 0 : sizes[`prefix-${index}`]!.width,
        width: Math.min(width, Math.ceil(sizes[`label-${index}`]!.width) + 0.5), height: Math.ceil(sizes[`label-${index}`]!.height) + 2 }] : []);
      const layout = stackChordLabels(labels, width, 4);
      return <View key={rowIndex} style={{ height: layout.height + row.height }}>
        {layout.labels.filter((label) => label.x !== label.anchorX).map((label, index) => <View key={`stem-${index}`} pointerEvents="none" style={{ position: 'absolute', left: label.anchorX, top: label.top + label.height - 2, height: layout.height - label.top - label.height + 3, width: 1, opacity: 0.4 }} className="bg-acc" />)}
        {layout.labels.map((label, index) => <Text key={index} style={{ ...chordStyle, position: 'absolute', left: label.x, top: label.top, width: label.width }} className="bg-bg font-figtree-semibold text-acc">{label.label}</Text>)}
        <Text style={{ ...lyricStyle, position: 'absolute', left: 0, top: layout.height, width, height: row.height }} numberOfLines={1} className="font-figtree text-ink">{row.text || ' '}</Text>
      </View>;
    }) : <Text style={lyricStyle} className="font-figtree text-ink">{content.text || ' '}</Text>}
  </View>;
}
