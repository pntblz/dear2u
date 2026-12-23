import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);

// Real SQLite behind the small part of the D1 interface the worker uses.
export function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('migrations/0001_cards.sql', root), 'utf8'));
  const prepare = (sql) => ({
    args: [],
    bind(...args) { return { ...this, args }; },
    async first() { return db.prepare(sql).get(...this.args) ?? null; },
    async run() { return db.prepare(sql).run(...this.args); },
  });
  return {
    prepare,
    async batch(statements) {
      db.exec('BEGIN');
      try {
        for (const s of statements) await s.run();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    count: () => db.prepare('SELECT count(*) n FROM cards').get().n,
  };
}

export const KEY = 'test-key';

export function makeEnv({ allow = true } = {}) {
  const asked = [];
  return { DB: makeDb(), CARD_KEY: KEY, asked, CREATE_LIMIT: { limit: async ({ key }) => { asked.push(key); return { success: allow }; } } };
}
