import type { SongDraft } from '@/domain/songs/types';

const prototypeSong = `{comment: Estrofa}
[G]Bajo la luz de la [D]tarde
[Em]vuelvo a casa [C]caminando
[G]el polvo sabe mi [D]nombre
[C]y el río va [G]cantando
{comment: Coro}
[C]Y si el camino se [G]pierde
[D]yo te espero en el [Em]portal
[C]con la guitarra [G]afinada
[D]y el café por [G]servir`;

export const sampleSongs: readonly SongDraft[] = [
  { title: 'Camino de tierra', artist: 'Duo Alameda', originalKey: { tonic: 'G', mode: 'major' }, chordPro: prototypeSong },
  { title: 'Río arriba', artist: 'Laura Mena', originalKey: { tonic: 'D', mode: 'major' }, chordPro: '{comment: Estrofa}\n[D]Río arriba va mi [A]voz\n[Bm]entre piedras y [G]sol\n{comment: Coro}\n[G]Canta el agua al [D]caminar\n[A]siempre vuelve a su [D]lugar' },
  { title: 'Casa de adobe', artist: 'Los del Patio', originalKey: { tonic: 'E', mode: 'minor' }, chordPro: '{comment: Estrofa}\n[Em]Casa de adobe y [C]cal\n[G]guarda mi forma de [D]amar' },
  { title: 'Hoja de marzo', artist: 'Tomás Rivera', originalKey: { tonic: 'A', mode: 'major' }, chordPro: '{comment: Estrofa}\n[A]Hoja de marzo al [E]viento\n[F#m]lleva lejos mi [D]canto' },
  { title: 'Luz de cocina', artist: 'Ana Cifuentes', originalKey: { tonic: 'C', mode: 'major' }, chordPro: '{comment: Estrofa}\n[C]Luz de cocina al [G]volver\n[Am]pan en la mesa y [F]café' },
  { title: 'Vuelta al cerro', artist: 'Los del Patio', originalKey: { tonic: 'F', mode: 'major' }, chordPro: '{comment: Estrofa}\n[F]Doy otra vuelta al [C]cerro\n[Dm]para encontrar el [Bb]cielo' },
  { title: 'Pan y sal', artist: 'Duo Alameda', originalKey: { tonic: 'Bb', mode: 'major' }, chordPro: '{comment: Coro}\n[Bb]Pan y sal para [F]compartir\n[Gm]una canción para [Eb]seguir' },
  { title: 'Mañana temprano', artist: 'Laura Mena', originalKey: { tonic: 'E', mode: 'major' }, chordPro: '{comment: Estrofa}\n[E]Mañana temprano [B]saldré\n[C#m]con mi guitarra te [A]buscaré' },
  { title: 'Plaza vacía', artist: 'Tomás Rivera', originalKey: { tonic: 'A', mode: 'minor' }, chordPro: '{comment: Estrofa}\n[Am]Plaza vacía al [Em]anochecer\n[F]queda una historia por [G]aprender' },
  { title: 'Agua de lluvia', artist: 'Ana Cifuentes', originalKey: { tonic: 'D', mode: 'major' }, chordPro: '{comment: Estrofa}\n[D]Agua de lluvia en el [G]cristal\n[A]trae recuerdos de mi [D]hogar' },
];
