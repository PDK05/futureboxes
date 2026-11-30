import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(new URL('./schema_v1.sql', import.meta.url), 'utf8'));
db.exec('PRAGMA user_version = 1');
let pass = 0, fail = 0;
const ok = (name, fn) => { try { fn(); pass++; } catch (e) { fail++; console.log('UNEXPECTED FAIL', name, e.message); } };
const bad = (name, fn) => { try { fn(); fail++; console.log('UNEXPECTED OK', name); } catch (e) { pass++; console.log('  rejected:', name, '->', e.message); } };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const DAY = 86400000, T0 = 1764400000000;
const ins = db.prepare(`INSERT INTO capsules (id, type, status, content, reflection_question, created_at, unlock_at)
  VALUES ($id, $type, 'locked', $content, $q, $created, $unlock)`);
const insP = db.prepare(`INSERT INTO capsule_photos (capsule_id, position, relative_path, width, height)
  VALUES ($c, $p, $path, $w, $h)`);
const cap = (n, type, extra = {}) => ins.run({ $id: uuid(n), $type: type, $content: 'Xin chào tương lai', $q: type === 'memory' ? null : 'Đạt chưa?', $created: T0, $unlock: T0 + n * DAY, ...extra });

ok('insert goal', () => cap(1, 'goal'));
ok('insert memory', () => cap(2, 'memory'));
ok('insert decision', () => cap(3, 'decision'));
ok('insert emotion', () => cap(4, 'emotion'));
bad('bad type', () => cap(5, 'love'));
bad('memory with question', () => cap(6, 'memory', { $q: 'x' }));
bad('goal without question', () => cap(7, 'goal', { $q: null }));
bad('empty content', () => cap(8, 'goal', { $content: ' \n\t ' }));
bad('content too long', () => cap(9, 'goal', { $content: 'a'.repeat(20001) }));
bad('question too long', () => cap(10, 'goal', { $q: 'a'.repeat(2001) }));
bad('unlock <= created', () => cap(11, 'goal', { $unlock: T0 }));
bad('unlock > 10y', () => cap(12, 'goal', { $unlock: T0 + 3655 * DAY }));
bad('int as text strict', () => cap(13, 'goal', { $created: 'abc' }));
bad('bad id length', () => ins.run({ $id: 'x', $type: 'goal', $content: 'a', $q: 'q', $created: T0, $unlock: T0 + DAY }));

const path = (n, p) => `capsules/${uuid(n)}/photo-${p}.jpg`;
ok('photo 0', () => insP.run({ $c: uuid(1), $p: 0, $path: path(1, 0), $w: 2048, $h: 1536 }));
ok('photo 1', () => insP.run({ $c: uuid(1), $p: 1, $path: path(1, 1), $w: 1200, $h: 900 }));
ok('photo 2', () => insP.run({ $c: uuid(1), $p: 2, $path: path(1, 2), $w: 900, $h: 1200 }));
bad('photo 4th (position 3)', () => insP.run({ $c: uuid(1), $p: 3, $path: path(1, 3), $w: 1, $h: 1 }));
bad('photo dup position', () => insP.run({ $c: uuid(1), $p: 0, $path: path(1, 9), $w: 1, $h: 1 }));
bad('photo absolute path', () => insP.run({ $c: uuid(3), $p: 0, $path: 'file:///var/x.jpg', $w: 1, $h: 1 }));
bad('photo other capsule dir', () => insP.run({ $c: uuid(3), $p: 0, $path: path(1, 5), $w: 1, $h: 1 }));
bad('photo dotdot', () => insP.run({ $c: uuid(3), $p: 0, $path: `capsules/${uuid(3)}/../x.jpg`, $w: 1, $h: 1 }));
bad('photo missing capsule', () => insP.run({ $c: uuid(99), $p: 0, $path: path(99, 0), $w: 1, $h: 1 }));
bad('photo update', () => db.exec(`UPDATE capsule_photos SET width = 10 WHERE capsule_id = '${uuid(1)}'`));

bad('edit content', () => db.exec(`UPDATE capsules SET content = 'x' WHERE id = '${uuid(1)}'`));
bad('edit unlock_at', () => db.exec(`UPDATE capsules SET unlock_at = unlock_at + 1 WHERE id = '${uuid(1)}'`));
bad('delete locked', () => db.exec(`DELETE FROM capsules WHERE id = '${uuid(1)}'`));
bad('delete photo of locked', () => db.exec(`DELETE FROM capsule_photos WHERE capsule_id = '${uuid(1)}'`));
ok('set notification_id', () => db.exec(`UPDATE capsules SET notification_id = 'capsule-${uuid(1)}' WHERE id = '${uuid(1)}' AND status = 'locked'`));

// sync locked -> ready
const now = T0 + 3.5 * DAY;
const r = db.prepare(`UPDATE capsules SET status = 'ready' WHERE status = 'locked' AND unlock_at <= ?`).run(now);
console.log('sync changes', r.changes, '(expect 3)');
bad('ready -> locked', () => db.exec(`UPDATE capsules SET status = 'locked' WHERE id = '${uuid(1)}'`));
bad('opened without opened_at', () => db.exec(`UPDATE capsules SET status = 'opened' WHERE id = '${uuid(2)}'`));
bad('goal opened without answer', () => db.prepare(`UPDATE capsules SET status='opened', opened_at=? WHERE id=?`).run(now, uuid(1)));
bad('goal answer 2', () => db.prepare(`UPDATE capsules SET status='opened', opened_at=?, reflection_answer=2 WHERE id=?`).run(now, uuid(1)));
bad('answer while ready', () => db.prepare(`UPDATE capsules SET reflection_answer=1 WHERE id=?`).run(uuid(1)));
const commit = db.prepare(`UPDATE capsules
   SET status = 'opened', opened_at = $now, reflection_answer = $answer
 WHERE id = $id
   AND (status = 'ready' OR (status = 'locked' AND unlock_at <= $now))`);
ok('open goal yes', () => { const x = commit.run({ $now: now, $answer: 1, $id: uuid(1) }); if (x.changes !== 1) throw new Error('changes ' + x.changes); });
ok('open memory', () => { const x = commit.run({ $now: now + 1, $answer: null, $id: uuid(2) }); if (x.changes !== 1) throw new Error('c'); });
bad('decision rating 6', () => commit.run({ $now: now, $answer: 6, $id: uuid(3) }));
ok('open decision 4', () => commit.run({ $now: now + 2, $answer: 4, $id: uuid(3) }));
ok('open again is no-op', () => { const x = commit.run({ $now: now + 5, $answer: 0, $id: uuid(1) }); if (x.changes !== 0) throw new Error('should be 0'); });
bad('change answer after opened', () => db.exec(`UPDATE capsules SET reflection_answer = 0 WHERE id = '${uuid(1)}'`));
bad('opened -> ready', () => db.exec(`UPDATE capsules SET status = 'ready', opened_at = NULL WHERE id = '${uuid(1)}'`));
ok('open locked emotion before time blocked', () => { const x = commit.run({ $now: now, $answer: 1, $id: uuid(4) }); if (x.changes !== 0) throw new Error('opened too early'); });
ok('clear notification after opened', () => db.exec(`UPDATE capsules SET notification_id = NULL WHERE id = '${uuid(1)}'`));
bad('add photo to opened', () => insP.run({ $c: uuid(2), $p: 0, $path: path(2, 0), $w: 1, $h: 1 }));

// home
for (let i = 20; i < 30; i++) cap(i, 'goal');
const home = db.prepare(`SELECT id, type, status, unlock_at FROM capsules
  WHERE status IN ('locked', 'ready') ORDER BY unlock_at ASC, created_at ASC, id ASC LIMIT 6`).all();
const cnt = db.prepare(`SELECT COUNT(*) AS total FROM capsules WHERE status IN ('locked', 'ready')`).get();
console.log('home', home.length, 'total', cnt.total);
for (const q of [
  `SELECT id, type, status, unlock_at FROM capsules WHERE status IN ('locked', 'ready') ORDER BY unlock_at ASC, created_at ASC, id ASC LIMIT 6`,
  `SELECT COUNT(*) FROM capsules WHERE status IN ('locked', 'ready')`,
  `SELECT id, unlock_at FROM capsules WHERE status = 'locked' ORDER BY unlock_at ASC LIMIT 64`,
  `UPDATE capsules SET status = 'ready' WHERE status = 'locked' AND unlock_at <= 1`,
  `SELECT id FROM capsules WHERE status = 'opened' ORDER BY opened_at DESC, created_at DESC, id DESC LIMIT 21`,
  `SELECT id FROM capsules WHERE status = 'opened' AND (opened_at, created_at, id) < (1, 2, 'x') ORDER BY opened_at DESC, created_at DESC, id DESC LIMIT 21`,
  `SELECT * FROM capsule_photos WHERE capsule_id = 'x' ORDER BY position`,
]) {
  console.log('PLAN', q.slice(0, 70), '=>', db.prepare('EXPLAIN QUERY PLAN ' + q).all().map(r => r.detail).join(' | '));
}
// archive paging
const page = db.prepare(`SELECT id, type, created_at, opened_at, reflection_answer,
    substr(ltrim(content, char(32, 9, 10, 13)), 1, 160) AS preview
  FROM capsules WHERE status = 'opened'
  ORDER BY opened_at DESC, created_at DESC, id DESC LIMIT $limit`).all({ $limit: 2 });
const last = page[page.length - 1];
const next = db.prepare(`SELECT id FROM capsules WHERE status = 'opened'
   AND (opened_at, created_at, id) < ($o, $c, $i)
  ORDER BY opened_at DESC, created_at DESC, id DESC LIMIT 21`).all({ $o: last.opened_at, $c: last.created_at, $i: last.id });
console.log('page1', page.map(p => p.id.slice(-2)), 'page2', next.map(p => p.id.slice(-2)));

// delete opened
db.exec('BEGIN');
db.prepare('DELETE FROM capsule_photos WHERE capsule_id = ?').run(uuid(1));
const d = db.prepare(`DELETE FROM capsules WHERE id = ? AND status = 'opened'`).run(uuid(1));
db.exec('COMMIT');
console.log('deleted', d.changes, 'photos left', db.prepare('SELECT COUNT(*) c FROM capsule_photos').get().c);
// cascade path check: make another opened capsule with photos
cap(40, 'memory');
insP.run({ $c: uuid(40), $p: 0, $path: path(40, 0), $w: 1, $h: 1 });
db.prepare(`UPDATE capsules SET status='opened', opened_at=? WHERE id=?`).run(T0 + 50 * DAY, uuid(40));
ok('cascade delete', () => db.prepare(`DELETE FROM capsules WHERE id = ?`).run(uuid(40)));
console.log('photos after cascade', db.prepare('SELECT COUNT(*) c FROM capsule_photos').get().c);
// settings upsert
const up = db.prepare(`INSERT INTO app_settings (key, value, updated_at) VALUES ($k, $v, $t)
  ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`);
up.run({ $k: 'onboarding_completed', $v: '1', $t: T0 }); up.run({ $k: 'onboarding_completed', $v: '1', $t: T0 + 1 });
console.log('settings', db.prepare('SELECT * FROM app_settings').all());
console.log('fk check', db.prepare('PRAGMA foreign_key_check').all().length, 'integrity', db.prepare('PRAGMA integrity_check').get());

// migration v2 example: add column + rebuild-free
db.exec('BEGIN');
db.exec(`ALTER TABLE capsules ADD COLUMN opened_from TEXT CHECK (opened_from IS NULL OR opened_from IN ('home', 'notification'))`);
db.exec('PRAGMA user_version = 2');
db.exec('ROLLBACK');
console.log('user_version after rollback', db.prepare('PRAGMA user_version').get());
console.log(`pass ${pass} fail ${fail}`);
ok('emoji 2000 family', () => cap(70, 'memory', { $content: '👨‍👩‍👧‍👦'.repeat(2000) }));
console.log('emoji length in sqlite', db.prepare('SELECT length(content) l FROM capsules WHERE id=?').get(uuid(70)).l);
const keep = JSON.stringify([uuid(20), uuid(21)]);
db.exec(`UPDATE capsules SET notification_id = 'capsule-' || id WHERE status = 'locked'`);
const rc = db.prepare(`UPDATE capsules SET notification_id = NULL
  WHERE status = 'locked' AND notification_id IS NOT NULL
    AND id NOT IN (SELECT value FROM json_each($keep))`).run({ $keep: keep });
console.log('reconcile cleared', rc.changes, 'remaining', db.prepare(`SELECT COUNT(*) c FROM capsules WHERE notification_id IS NOT NULL`).get().c);
console.log('PLAN home', db.prepare(`EXPLAIN QUERY PLAN SELECT id FROM capsules WHERE status IN ('locked','ready') ORDER BY unlock_at ASC, created_at ASC, id ASC LIMIT 6`).all().map(r=>r.detail));
console.log(`final pass ${pass} fail ${fail}`);
