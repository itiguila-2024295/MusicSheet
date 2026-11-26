import { Text, View, useWindowDimensions } from 'react-native';
import type { ParsedChordLine } from '@/domain/music/types';

export function ChordLine({ line, isStageMode = false, zoom = 1 }: { line: ParsedChordLine; isStageMode?: boolean; zoom?: number }) {
  const { fontScale } = useWindowDimensions();
  if (line.type === 'section') return isStageMode ? null : <Text className="mb-[6px] mt-3 font-figtree-semibold text-[12px] text-mute">{line.sectionTitle}</Text>;
  const cells = line.segments.flatMap((segment) => {
    const words = segment.lyric.match(/\S+\s*|\s+/gu) ?? [''];
    return words.map((lyric, index) => ({ lyric, chord: index === 0 ? segment.chord : null }));
  });
  return <View className={`flex-row flex-wrap ${isStageMode ? 'mb-[14px]' : 'mb-2'}`} accessibilityLabel={line.segments.map((segment) => `${segment.chord ?? ''} ${segment.lyric}`).join('')}>
    {cells.map((segment, index) => <View key={index} style={{ maxWidth: '100%' }} accessible={false}>
      <Text className={`pr-[6px] font-figtree-semibold text-acc ${isStageMode ? 'text-[19px]' : 'text-[13px]'}`} style={{ minHeight: (isStageMode ? 26 : 18) * fontScale * zoom, lineHeight: (isStageMode ? 26 : 18) * zoom, fontSize: (isStageMode ? 19 : 13) * zoom }}>
        {segment.chord ?? '\u00a0'}
      </Text>
      <Text style={{ fontSize: (isStageMode ? 21 : 15) * zoom, lineHeight: (isStageMode ? 27.3 : 20.25) * zoom }} className={`font-figtree text-ink ${isStageMode ? 'text-[21px] leading-[27.3px]' : 'text-[15px] leading-[20.25px]'}`}>{segment.lyric || '\u00a0'}</Text>
    </View>)}
  </View>;
}
