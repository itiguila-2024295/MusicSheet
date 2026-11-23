import type { ActiveSession } from './types';

export function moveSession(session: ActiveSession, direction: -1 | 1): ActiveSession {
  const index = session.entries.findIndex((entry) => entry.item.id === session.activeItemId);
  const next = session.entries[index + direction];
  return next ? { ...session, activeItemId: next.item.id } : session;
}

export function validateOrder(existing: readonly string[], requested: readonly string[]): void {
  if (existing.length !== requested.length || new Set(requested).size !== requested.length || requested.some((id) => !existing.includes(id))) {
    throw new Error('Reorder must contain every existing item exactly once');
  }
}
