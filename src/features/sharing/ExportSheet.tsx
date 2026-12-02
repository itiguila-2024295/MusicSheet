import { Platform, Text, View } from 'react-native';
import { BrandLogo } from '@/shared/branding/BrandLogo';
import { exportFooterLabel, exportHeaderLabel, exportRowFontSize, exportRowHeight, PAGE_HEIGHT, PAGE_WIDTH, rowChordLines, SHEET, type ExportPage } from '@/domain/songs/export-layout';

export function ExportSheet({ page, fontSize, index, total }: { page: ExportPage; fontSize: number; index: number; total: number }) {
  const family = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
  return <>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: SHEET.accent }} />
    <View style={{ position: 'absolute', top: 26, left: SHEET.margin, right: SHEET.margin, height: 38, borderBottomWidth: 1, borderColor: SHEET.line, flexDirection: 'row', gap: 9, alignItems: 'flex-start' }}>
      <View style={{ borderRadius: 5, backgroundColor: '#7A3F1C' }}><BrandLogo theme="guitarra" size={24} /></View>
      <Text allowFontScaling={false} style={{ fontFamily: 'Newsreader_600SemiBold', fontSize: 15, color: SHEET.ink, paddingTop: 4 }}>ChartBook</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={{ marginLeft: 'auto', paddingTop: 8, fontFamily: 'Figtree_400Regular', fontSize: 8, letterSpacing: 1, color: SHEET.mute }}>{exportHeaderLabel(page)}</Text>
    </View>
    <View style={{ position: 'absolute', top: SHEET.contentTop + 4, left: SHEET.margin, right: SHEET.margin }}>
      {page.continuation && <Text allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', top: -16, fontFamily: 'Figtree_400Regular', fontSize: 8, color: SHEET.mute, maxWidth: PAGE_WIDTH - SHEET.margin * 2 }}>{page.songTitle}</Text>}
      {page.rows.map((row, rowIndex) => {
        const size = exportRowFontSize(row.kind, fontSize);
        return <View key={rowIndex} style={{ height: exportRowHeight(row, fontSize), overflow: 'hidden', ...(row.kind === 'section' ? { backgroundColor: SHEET.soft, borderLeftWidth: 3, borderColor: SHEET.accent, paddingTop: 5, paddingLeft: 10 } : {}) }}>
          {rowChordLines(row).map((line, lineIndex) => <Text key={lineIndex} allowFontScaling={false} numberOfLines={1} style={{ height: fontSize * 1.5, lineHeight: fontSize * 1.5, fontSize, fontFamily: family, fontWeight: 'bold', color: SHEET.accent, includeFontPadding: false }}>{line}</Text>)}
          <Text allowFontScaling={false} numberOfLines={1} style={{ lineHeight: row.kind === 'lyric' ? fontSize * 1.5 : size * 1.2, fontSize: size, fontFamily: row.kind === 'title' ? 'Newsreader_600SemiBold' : row.kind === 'lyric' ? family : 'Figtree_400Regular', fontWeight: row.kind === 'section' ? '600' : 'normal', color: row.kind === 'meta' ? SHEET.mute : row.kind === 'section' ? SHEET.accent : SHEET.ink, includeFontPadding: false }}>{row.text || ' '}</Text>
        </View>;
      })}
    </View>
    <View style={{ position: 'absolute', top: PAGE_HEIGHT - 41, left: SHEET.margin, right: SHEET.margin, borderTopWidth: 1, borderColor: SHEET.line, paddingTop: 9, flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text allowFontScaling={false} style={{ fontFamily: 'Figtree_400Regular', fontSize: 8, color: SHEET.mute }}>{exportFooterLabel(page)}</Text>
      <Text allowFontScaling={false} style={{ fontFamily: 'Figtree_400Regular', fontSize: 8, color: SHEET.mute }}>{index + 1} / {total}</Text>
    </View>
  </>;
}
