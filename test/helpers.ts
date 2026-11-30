import type { NewCapsuleRecord } from '../src/data/capsule-repository';
import { runMigrations } from '../src/data/migrations';
import { buildPhotoPath } from '../src/domain/mappers';
import { NodeSqliteAdapter } from './sqlite-adapter';

export const DAY = 86_400_000;
export const T0 = 1_764_400_000_000;

export function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export async function createMigratedDb(): Promise<NodeSqliteAdapter> {
  const db = new NodeSqliteAdapter();
  await runMigrations(db);
  return db;
}

export function record(n: number, overrides: Partial<NewCapsuleRecord> = {}): NewCapsuleRecord {
  const type = overrides.type ?? 'goal';
  return {
    id: uuid(n),
    type,
    content: `Nội dung ${n}`,
    reflectionQuestion: type === 'memory' ? null : 'Đạt chưa?',
    unlockAt: T0 + n * DAY,
    photos: [],
    ...overrides,
  };
}

export function photo(n: number, position: number) {
  return { position, relativePath: buildPhotoPath(uuid(n), position), width: 800, height: 600 };
}
