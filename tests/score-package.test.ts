import { describe, expect, it } from 'vitest';
import { scorePackageSchema, validateScoreBytes } from '../src/data/validation/score-package-schema';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import { readScorePackage } from '../src/data/validation/score-archive';

describe('score package contracts', () => {
  const song = { title: 'Una canción', artist: '', chordPro: '', originalKey: { tonic: 'C', mode: 'major' } };
  it('accepts a score-only song and multiple instrument arrangements', () => {
    expect(scorePackageSchema.parse({ kind: 'cancionero-score-song', version: 1, song, scores: ['Trompeta', 'Piano'].map((instrument) => ({ title: instrument, instrument, pages: [{ fileName: 'page.pdf', mimeType: 'application/pdf' }] })) }).scores).toHaveLength(2);
  });
  it('rejects absolute and traversal paths from shared packages', () => {
    for (const fileName of ['../page.pdf', '/page.pdf', 'file:///private/page.pdf', 'a/b.pdf']) {
      expect(() => scorePackageSchema.parse({ kind: 'cancionero-score-song', version: 1, song, scores: [{ title: 'Voz', instrument: 'Trompeta', pages: [{ fileName, mimeType: 'application/pdf' }] }] })).toThrow();
    }
  });
  it('rejects disguised files and accepts supported signatures', () => {
    expect(() => validateScoreBytes(new TextEncoder().encode('<html>'), 'application/pdf')).toThrow();
    expect(() => validateScoreBytes(new TextEncoder().encode('%PDF-1.7'), 'application/pdf')).not.toThrow();
    expect(() => validateScoreBytes(new Uint8Array([255, 216, 255]), 'image/jpeg')).not.toThrow();
    expect(() => validateScoreBytes(new Uint8Array(), 'image/png')).toThrow();
  });
  it('round trips a complete ZIP and rejects missing pages and malicious archive paths', () => {
    const manifest = { kind: 'cancionero-score-song', version: 1, song, scores: [{ title: 'Voz', instrument: 'Trompeta', pages: [{ fileName: 'page.pdf', mimeType: 'application/pdf' }] }] };
    const files = { 'manifest.json': strToU8(JSON.stringify(manifest)), 'scores/page.pdf': strToU8('%PDF-1.7') };
    expect(readScorePackage(zipSync(files)).documents[0]?.files[0]?.bytes).toEqual(files['scores/page.pdf']);
    expect(() => readScorePackage(zipSync({ 'manifest.json': files['manifest.json'] }))).toThrow('Missing score page');
    expect(() => readScorePackage(zipSync({ ...files, '../outside.pdf': files['scores/page.pdf'] }))).toThrow('Invalid archive');
    expect(() => readScorePackage(zipSync({ ...files, 'scores/bomb.pdf': new Uint8Array(16 * 1024 * 1024) }))).toThrow('Invalid archive');
  });
  it('migrates an existing song without changing chords and cascades score metadata', () => {
    const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys=ON');
    db.exec(readFileSync('src/data/database/migrations/0000_initial.sql', 'utf8'));
    db.exec("INSERT INTO songs VALUES ('song','Título','Autor','[G]Letra','Letra','G','major',0,1,1,NULL)");
    db.exec(readFileSync('src/data/database/migrations/0003_scores.sql', 'utf8'));
    db.exec("INSERT INTO scores VALUES ('score','song','Voz','Trompeta',1); INSERT INTO score_pages VALUES ('page','score',0,'page.pdf','application/pdf')");
    expect(db.prepare('SELECT chord_pro FROM songs').get()?.chord_pro).toBe('[G]Letra');
    db.exec("DELETE FROM songs WHERE id='song'");
    expect(db.prepare('SELECT count(*) AS n FROM score_pages').get()?.n).toBe(0); db.close();
  });
});
