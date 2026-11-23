import { afterEach, expect, it, vi } from 'vitest';
import { geminiErrorMessage, requestScan } from '../src/data/scanner/gemini-api';

afterEach(() => vi.unstubAllGlobals());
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
