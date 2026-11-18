export function buildSearchExpression(text: string): string | null {
  const terms = text.match(/[\p{L}\p{N}]+/gu)?.slice(0, 20);
  return terms?.length ? terms.map((term) => `"${term}"*`).join(' AND ') : null;
}
