import { afterEach, expect, it, vi } from 'vitest';
import { geminiErrorMessage, requestScan } from '../src/data/scanner/gemini-api';

afterEach(() => vi.unstubAllGlobals());
it('returns a reviewable draft for printed brackets, prefixed chords and mismatched anchors', async () => {
  const layout = { title: 'Prueba', artist: '', originalKey: { tonic: 'G', mode: 'major' }, warnings: [],
    lines: [{ kind: 'lyric', text: '[ Luz del camino ]x2', chords: [{ symbol: '4Dxxx', anchor: 'otra palabra', occurrence: 0, alternative: '', beats: null }] }] };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(layout) }] } }] }))));
  const draft = await requestScan('test-image', 'test-credential', new AbortController().signal);
  expect(draft.chordPro).toContain('［ Luz del camino ］x2');
  expect(draft.chordPro).toContain('[D|beats=4|hits=3]'); expect(draft.warnings?.length).toBeGreaterThan(0);
});
it('describes a broken response envelope without blaming image clarity', async () => {
  const payload = { title: 'Prueba', artist: '', originalKey: { tonic: 'G', mode: 'major' }, lines: 'invalid' };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(payload) }] } }] }))));
  await expect(requestScan('test-image', 'test-credential', new AbortController().signal)).rejects.toThrow('formato no válido');
});
it('validates a structured scan and converts anchored chords without losing annotations', async () => {
  const layout = { title: 'Prueba', artist: '', originalKey: { tonic: 'G', mode: 'major' }, warnings: ['Revisar el acorde final'],
    lines: [{ kind: 'lyric', text: 'Luz', chords: [{ symbol: 'G', anchor: 'Luz', occurrence: 0, beats: 8, hits: 4 }] }] };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(layout) }] } }] }))));
  await expect(requestScan('test-image', 'test-credential', new AbortController().signal)).resolves.toMatchObject({
    chordPro: '[G|beats=8|hits=4]Luz', warnings: ['Revisar el acorde final'],
  });
});
it('sends the supported response schema and validates the returned draft', async () => {
  const draft = { title: 'Prueba', artist: '', chordPro: '[C]Luz', originalKey: { tonic: 'C', mode: 'major' } };
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(draft) }] } }] })));
  vi.stubGlobal('fetch', fetchMock);
  await expect(requestScan('test-image', 'test-credential', new AbortController().signal)).resolves.toEqual(draft);
  const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(call[0]).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
  const body = JSON.parse(String(call[1].body)) as { generationConfig: { responseSchema: unknown; responseJsonSchema?: unknown } };
  expect(body.generationConfig.responseSchema).toBeDefined();
  expect(body.generationConfig.responseJsonSchema).toBeUndefined();
});
it('distinguishes HTTP errors without echoing upstream credentials', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { status: 'INVALID_ARGUMENT', message: 'secret-credential', details: [{ reason: 'API_KEY_INVALID' }] } }), { status: 400 })));
  await expect(requestScan('test', 'test', new AbortController().signal)).rejects.toThrow('clave de Gemini no es válida');
  expect(geminiErrorMessage(400, { error: { message: 'secret-credential' } })).not.toContain('secret-credential');
  expect(geminiErrorMessage(429, {})).toContain('cuota');
  expect(geminiErrorMessage(503, {})).toContain('temporalmente');
  expect(geminiErrorMessage(404, {})).toContain('modelo');
});
it('reports network failures separately and rejects malformed drafts', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Network request failed'); }));
  await expect(requestScan('test', 'test', new AbortController().signal)).rejects.toThrow('conectar con Gemini');
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"title":"Only title"}' }] } }] }))));
  await expect(requestScan('test', 'test', new AbortController().signal)).rejects.toThrow();
});
