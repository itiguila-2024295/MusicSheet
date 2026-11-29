import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Share from 'react-native-share';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import type { Song } from '@/domain/songs/types';
import type { CapoOffset, MusicalKey } from '@/domain/music/types';
import { parseChordPro } from '@/domain/music/chordpro-parser';
import { transposeSong } from '@/domain/music/transpose';
import { formatKey } from '@/domain/music/notation';
import { paginateSongs, rowChordLines, songPagesHtml, PAGE_HEIGHT, PAGE_WIDTH, type ExportPage } from '@/domain/songs/export-layout';
import { exportSongs } from '@/data/backup/song-transfer';
import { ActionButton } from '@/shared/components/ActionButton';
import { useAppStore } from '@/state/app-store';

export interface ShareContext { key: MusicalKey; capo: CapoOffset }
export function SongShareModal({ songs, current, onClose, embedded = false, onBusyChange }: { onBusyChange?: (value: boolean) => void; embedded?: boolean; songs: readonly Song[]; current?: ShareContext; onClose: () => void }) {
  const [fontSize, setFontSize] = useState(12); const [shownTone, setShownTone] = useState(false); const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false); const [progress, setProgress] = useState(''); const lock = useRef(false);
  const pageRef = useRef<ComponentRef<typeof View>>(null); const renderedIndex = useRef(-1);
  const layoutWaiter = useRef<(() => void) | null>(null); const mounted = useRef(true);
  const notation = useAppStore((state) => state.notation); const { width } = useWindowDimensions();
  const showBeats = useAppStore((state) => state.showBeats);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; layoutWaiter.current?.(); }; }, []);
  const layout = useMemo(() => {
    try {
      return { pages: paginateSongs(songs.map((song) => {
        const key = shownTone && current ? current.key : song.originalKey;
        const capo = shownTone && current ? current.capo : 0;
        return { title: song.title, artist: song.artist, showBeats, keyLabel: `Tono ${formatKey(key, notation)} · cejilla ${capo}`,
          lines: transposeSong(parseChordPro(song.chordPro).lines, { originalKey: song.originalKey, soundingKey: key, capoOffset: capo, notation }).lines };
      }), fontSize), error: false };
    } catch { return { pages: [], error: true }; }
  }, [songs, current, shownTone, notation, fontSize, showBeats]);
  const activeIndex = Math.min(index, Math.max(0, layout.pages.length - 1));
  const page = layout.pages[activeIndex]; const scale = Math.min(1, (width - 36) / PAGE_WIDTH);
  const run = async (work: () => Promise<void>) => {
    if (lock.current) return; lock.current = true; setBusy(true); onBusyChange?.(true);
    try { if (!await Sharing.isAvailableAsync()) throw new Error('Sharing unavailable'); await work(); }
    catch { if (mounted.current) Alert.alert('No se pudo compartir', 'Revisa el espacio disponible y que la app esté actualizada. Inténtalo de nuevo.'); }
    finally { lock.current = false; onBusyChange?.(false); if (mounted.current) { setBusy(false); setProgress(''); } }
  };
  const capturePage = async (target: number): Promise<string> => {
    if (!mounted.current) throw new Error('Closed export');
    if (renderedIndex.current !== target) {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => { layoutWaiter.current = null; reject(new Error('Page rendering timed out')); }, 10000);
        layoutWaiter.current = () => { clearTimeout(timeout); resolve(); };
        setIndex(target);
      });
    }
    if (!mounted.current || !pageRef.current) throw new Error('Page unavailable');
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const uri = await captureRef(pageRef, { result: 'tmpfile', format: 'png', width: PAGE_WIDTH * 2, height: PAGE_HEIGHT * 2 });
    const copy = new File(Paths.cache, `cancionero-${Date.now()}-${target + 1}.png`);
    try { await new File(uri).copy(copy); } finally { releaseCapture(uri); }
    return copy.uri;
  };
  const images = async (all: boolean) => {
    const urls: string[] = [];
    for (const target of all ? layout.pages.map((_, pageIndex) => pageIndex) : [activeIndex]) {
      setProgress(`Preparando imagen ${urls.length + 1} de ${all ? layout.pages.length : 1}…`);
      urls.push(await capturePage(target));
    }
    // Keep shared cache files available: receiving apps may read after dismissal.
    await Share.open({ urls, type: 'image/png', title: 'Compartir canciones', failOnCancel: false, useInternalStorage: true });
  };
  const content = <><SafeAreaView className="flex-1 bg-bg">
    <View className="p-[18px]"><Text className="font-newsreader-semibold text-[24px] text-ink">Compartir / Exportar</Text></View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 40, gap: 12 }}>
      <ActionButton label="Cerrar" secondary disabled={busy} onPress={onClose} />
      <Text className="font-figtree text-mute">{songs.length} {songs.length === 1 ? 'canción' : 'canciones'} · PDF e imágenes incluyen todo el contenido, dividido en páginas A4. El JSON siempre conserva los acordes originales.</Text>
      <ActionButton label="Compartir canciones en JSON" disabled={busy} onPress={() => { void run(async () => {
        const file = new File(Paths.cache, `canciones-${Date.now()}.json`); await file.create(); await file.write(exportSongs(songs));
        if (file.size > 25 * 1024 * 1024) { await file.delete(); throw new Error('Song package exceeds import limit'); }
        await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
      }); }} />
      {current && <ActionButton label={shownTone ? 'Usando tono mostrado · cambiar a original' : 'Usando tono original · cambiar a mostrado'} secondary disabled={busy} onPress={() => { setIndex(0); setShownTone((value) => !value); }} />}
      {shownTone && current && songs[0] && current.key.mode !== songs[0].originalKey.mode && <Text className="font-figtree text-mute">La exportación incluye la adaptación de modo. Revisa la melodía.</Text>}
      <View className="flex-row flex-wrap gap-2">{[10, 12, 14, 16].map((size) => <ActionButton key={size} label={`Letra ${size}${fontSize === size ? ' ✓' : ''}`} secondary disabled={busy} onPress={() => { setFontSize(size); setIndex(0); }} />)}</View>
      {layout.error && <Text className="font-figtree text-ink">La selección supera el espacio disponible por página o el límite de 100 páginas. Reduce el tamaño de letra o comparte menos canciones.</Text>}
      <View className="flex-row flex-wrap gap-2"><ActionButton label="Compartir PDF" disabled={busy || !page} onPress={() => { void run(async () => {
        const file = await Print.printToFileAsync({ html: songPagesHtml(layout.pages, fontSize), width: PAGE_WIDTH, height: PAGE_HEIGHT, margins: { top: 0, bottom: 0, left: 0, right: 0 } });
        const named = new File(Paths.cache, `cancionero-${Date.now()}.pdf`); await new File(file.uri).copy(named);
        await Sharing.shareAsync(named.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      }); }} />
        <ActionButton label="Todas las imágenes" secondary disabled={busy || !page} onPress={() => { void run(() => images(true)); }} />
        <ActionButton label="Imagen de esta página" secondary disabled={busy || !page} onPress={() => { void run(() => images(false)); }} />
      </View>
      {!!progress && <Text accessibilityLiveRegion="polite" className="font-figtree text-mute">{progress}</Text>}
      {page && <>
        <View className="flex-row items-center justify-between gap-2"><ActionButton label="Anterior" secondary disabled={busy || activeIndex === 0} onPress={() => setIndex(activeIndex - 1)} /><Text className="font-figtree text-mute">{activeIndex + 1}/{layout.pages.length}</Text><ActionButton label="Siguiente" secondary disabled={busy || activeIndex >= layout.pages.length - 1} onPress={() => setIndex(activeIndex + 1)} /></View>
        <View style={{ width: PAGE_WIDTH * scale, height: PAGE_HEIGHT * scale, overflow: 'hidden' }}>
          <View style={{ transform: [{ scale }], transformOrigin: 'top left', width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
            <View ref={pageRef} collapsable={false} key={`${activeIndex}-${fontSize}-${shownTone}`} onLayout={() => { renderedIndex.current = activeIndex; layoutWaiter.current?.(); layoutWaiter.current = null; }} style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT, padding: 32, backgroundColor: '#ffffff' }}>
              <PageContent page={page} fontSize={fontSize} />
              <Text allowFontScaling={false} style={{ position: 'absolute', bottom: 20, left: 32, fontSize: 10, color: '#666666' }}>Cancionero · {activeIndex + 1}/{layout.pages.length}</Text>
            </View>
          </View>
        </View>
      </>}
    </ScrollView>
  </SafeAreaView></>;
  return embedded ? content : <Modal visible animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>{content}</Modal>;
}
function PageContent({ page, fontSize }: { page: ExportPage; fontSize: number }) {
  const family = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
  return <>{page.rows.map((row, index) => <View key={index}>
    {rowChordLines(row).map((line, lineIndex) => <Text key={lineIndex} allowFontScaling={false} numberOfLines={1} style={{ height: fontSize * 1.5, lineHeight: fontSize * 1.5, fontSize, fontFamily: family, fontWeight: 'bold', color: '#8A4B24', includeFontPadding: false }}>{line}</Text>)}
    <Text allowFontScaling={false} numberOfLines={1} style={{ height: fontSize * 1.5, lineHeight: fontSize * 1.5, fontSize, fontFamily: family, fontWeight: row.kind === 'title' || row.kind === 'section' ? 'bold' : 'normal', color: row.kind === 'meta' ? '#666666' : '#201810', includeFontPadding: false }}>{row.text || ' '}</Text>
  </View>)}</>;
}
