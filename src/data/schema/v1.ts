/**
 * Lược đồ phiên bản 1 (bước nâng cấp 0 -> 1).
 * Nội dung phải khớp từng ký tự với design/erd/schema_v1.sql
 * (có test so sánh trong v1.test.ts). KHÔNG sửa tay: muốn đổi lược đồ thì thêm bước nâng cấp mới.
 */
export const SCHEMA_V1_SQL = `CREATE TABLE capsules (
  id                  TEXT    PRIMARY KEY NOT NULL
                      CHECK (length(id) = 36),
  type                TEXT    NOT NULL
                      CHECK (type IN ('emotion', 'goal', 'memory', 'decision')),
  status              TEXT    NOT NULL DEFAULT 'locked'
                      CHECK (status IN ('locked', 'ready', 'opened')),
  content             TEXT    NOT NULL
                      CHECK (length(trim(content, char(32, 9, 10, 13))) > 0
                             AND length(content) <= 20000),
  reflection_question TEXT
                      CHECK (reflection_question IS NULL
                             OR (length(trim(reflection_question, char(32, 9, 10, 13))) > 0
                                 AND length(reflection_question) <= 2000)),
  reflection_answer   INTEGER,
  created_at          INTEGER NOT NULL CHECK (created_at > 0),
  unlock_at           INTEGER NOT NULL,
  opened_at           INTEGER CHECK (opened_at IS NULL OR opened_at > 0),
  notification_id     TEXT,

  CHECK (unlock_at > created_at),
  CHECK (unlock_at <= created_at + 315705600000),          -- 3654 ngày
  CHECK ((type = 'memory') = (reflection_question IS NULL)),
  CHECK ((status = 'opened') = (opened_at IS NOT NULL)),
  CHECK (
    CASE
      WHEN status <> 'opened' OR type = 'memory' THEN reflection_answer IS NULL
      WHEN type IN ('emotion', 'goal')
        THEN reflection_answer IS NOT NULL AND reflection_answer IN (0, 1)
      WHEN type = 'decision'
        THEN reflection_answer IS NOT NULL AND reflection_answer BETWEEN 1 AND 5
      ELSE 0
    END
  )
) STRICT;

CREATE TABLE capsule_photos (
  id            INTEGER PRIMARY KEY,
  capsule_id    TEXT    NOT NULL
                REFERENCES capsules (id) ON DELETE CASCADE,
  position      INTEGER NOT NULL CHECK (position BETWEEN 0 AND 2),
  relative_path TEXT    NOT NULL UNIQUE
                CHECK (substr(relative_path, 1, length(capsule_id) + 10) = 'capsules/' || capsule_id || '/'
                       AND instr(relative_path, '..') = 0),
  width         INTEGER NOT NULL CHECK (width BETWEEN 1 AND 2048),
  height        INTEGER NOT NULL CHECK (height BETWEEN 1 AND 2048),
  UNIQUE (capsule_id, position)
) STRICT;

CREATE TABLE app_settings (
  key        TEXT    PRIMARY KEY NOT NULL CHECK (length(key) BETWEEN 1 AND 64),
  value      TEXT    NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;

-- Màn hình Chính: hộp chưa mở, unlock_at tăng dần
CREATE INDEX idx_capsules_pending
  ON capsules (unlock_at, created_at, id)
  WHERE status IN ('locked', 'ready');

-- Đồng bộ locked -> ready, đối soát thông báo
CREATE INDEX idx_capsules_locked
  ON capsules (unlock_at)
  WHERE status = 'locked';

-- Lưu trữ: opened_at giảm dần, phân trang theo con trỏ
CREATE INDEX idx_capsules_archive
  ON capsules (opened_at DESC, created_at DESC, id DESC)
  WHERE status = 'opened';

CREATE TRIGGER trg_capsules_immutable
BEFORE UPDATE OF id, type, content, reflection_question, created_at, unlock_at ON capsules
BEGIN
  SELECT RAISE(ABORT, 'capsule_immutable');
END;

CREATE TRIGGER trg_capsules_status_forward
BEFORE UPDATE OF status ON capsules
WHEN NOT (
  NEW.status = OLD.status
  OR (OLD.status = 'locked' AND NEW.status IN ('ready', 'opened'))
  OR (OLD.status = 'ready'  AND NEW.status = 'opened')
)
BEGIN
  SELECT RAISE(ABORT, 'capsule_status_backward');
END;

CREATE TRIGGER trg_capsules_answer_once
BEFORE UPDATE OF reflection_answer, opened_at ON capsules
WHEN OLD.status = 'opened'
  AND (NEW.reflection_answer IS NOT OLD.reflection_answer
       OR NEW.opened_at IS NOT OLD.opened_at)
BEGIN
  SELECT RAISE(ABORT, 'capsule_answer_final');
END;

CREATE TRIGGER trg_capsules_delete_only_opened
BEFORE DELETE ON capsules
WHEN OLD.status <> 'opened'
BEGIN
  SELECT RAISE(ABORT, 'capsule_not_opened');
END;

CREATE TRIGGER trg_photos_insert_only_locked
BEFORE INSERT ON capsule_photos
WHEN NOT EXISTS (SELECT 1 FROM capsules WHERE id = NEW.capsule_id AND status = 'locked')
BEGIN
  SELECT RAISE(ABORT, 'photo_capsule_not_locked');
END;

CREATE TRIGGER trg_photos_immutable
BEFORE UPDATE ON capsule_photos
BEGIN
  SELECT RAISE(ABORT, 'photo_immutable');
END;

CREATE TRIGGER trg_photos_delete_only_opened
BEFORE DELETE ON capsule_photos
WHEN EXISTS (SELECT 1 FROM capsules WHERE id = OLD.capsule_id AND status <> 'opened')
BEGIN
  SELECT RAISE(ABORT, 'photo_capsule_not_opened');
END;
`;
