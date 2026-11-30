-- SCHEMA_V2_SQL (bước 1 -> 2)
ALTER TABLE capsules
  ADD COLUMN title TEXT CHECK (title IS NULL OR length(title) <= 1000);

-- Tiêu đề cũng không được sửa sau khi khóa: dựng lại trigger với cột mới
DROP TRIGGER trg_capsules_immutable;
CREATE TRIGGER trg_capsules_immutable
BEFORE UPDATE OF id, type, content, reflection_question, created_at, unlock_at, title ON capsules
BEGIN
  SELECT RAISE(ABORT, 'capsule_immutable');
END;
