import { DatabaseSync } from 'node:sqlite';

import type { Database } from '../src/data/types';

type Named = Record<string, unknown>;

function bind(args: unknown[]): { named: Named | null; positional: unknown[] } {
  const list = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args;
  if (list.length === 1 && list[0] !== null && typeof list[0] === 'object' && !Array.isArray(list[0])) {
    return { named: list[0] as Named, positional: [] };
  }
  return { named: null, positional: list };
}

/**
 * Bộ chuyển đổi giả lập giao diện `expo-sqlite` bằng `node:sqlite`, để test chạy SQL THẬT
 * (ràng buộc CHECK, trigger, khóa ngoại). Chỉ hỗ trợ phần giao diện mà lớp dữ liệu dùng.
 */
export class NodeSqliteAdapter implements Database {
  readonly raw: DatabaseSync;
  inTransaction = false;
  /** Ép lỗi ở lần execAsync kế tiếp có chứa chuỗi này (kiểm tra hoàn tác). */
  failNextExecContaining: string | null = null;

  constructor(path = ':memory:') {
    this.raw = new DatabaseSync(path);
  }

  async execAsync(source: string): Promise<void> {
    if (this.failNextExecContaining !== null && source.includes(this.failNextExecContaining)) {
      this.failNextExecContaining = null;
      throw new Error('forced_exec_failure');
    }
    this.raw.exec(source);
  }

  async runAsync(source: string, ...args: unknown[]) {
    const { named, positional } = bind(args);
    const stmt = this.raw.prepare(source);
    const result = named ? stmt.run(named as never) : stmt.run(...(positional as never[]));
    return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
  }

  async getAllAsync<T>(source: string, ...args: unknown[]): Promise<T[]> {
    const { named, positional } = bind(args);
    const stmt = this.raw.prepare(source);
    const rows = named ? stmt.all(named as never) : stmt.all(...(positional as never[]));
    return rows as unknown as T[];
  }

  async getFirstAsync<T>(source: string, ...args: unknown[]): Promise<T | null> {
    const { named, positional } = bind(args);
    const stmt = this.raw.prepare(source);
    const row = named ? stmt.get(named as never) : stmt.get(...(positional as never[]));
    return (row as unknown as T) ?? null;
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    this.raw.exec('BEGIN');
    this.inTransaction = true;
    try {
      await task();
      this.raw.exec('COMMIT');
    } catch (error) {
      this.raw.exec('ROLLBACK');
      throw error;
    } finally {
      this.inTransaction = false;
    }
  }

  close(): void {
    this.raw.close();
  }
}
