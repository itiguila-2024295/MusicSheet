import { strFromU8, unzipSync } from 'fflate';
import { scorePackageSchema, SCORE_FILE_LIMIT, SCORE_PACKAGE_LIMIT, validateScoreBytes } from './score-package-schema';

export function readScorePackage(bytes: Uint8Array) {
  if (bytes.length > SCORE_PACKAGE_LIMIT) throw new Error('Package too large');
  let total = 0; let count = 0; const names = new Set<string>();
  const files = unzipSync(bytes, { filter: (entry) => {
    total += entry.originalSize; count++;
    if (names.has(entry.name) || count > 401 || total > SCORE_PACKAGE_LIMIT || entry.originalSize > SCORE_FILE_LIMIT ||
      !(entry.name === 'manifest.json' || /^scores\/[a-zA-Z0-9-]+\.(pdf|jpg|png)$/.test(entry.name))) throw new Error('Invalid archive');
    names.add(entry.name); return true;
  } });
  if (!files['manifest.json']) throw new Error('Missing manifest');
  const manifest = scorePackageSchema.parse(JSON.parse(strFromU8(files['manifest.json'])) as unknown);
  const documents = manifest.scores.map((score) => ({ ...score, files: score.pages.map((page) => {
    const data = files[`scores/${page.fileName}`]; if (!data) throw new Error('Missing score page');
    validateScoreBytes(data, page.mimeType); return { bytes: data, mimeType: page.mimeType };
  }) }));
  return { manifest, documents };
}
