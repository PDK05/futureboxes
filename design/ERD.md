# Thiết kế cơ sở dữ liệu (bước Thiết kế 2.5)

**Phiên bản lược đồ:** 1 · **Cập nhật:** 2026-11-30 · **Nguồn yêu cầu:** `PRD.md` v1.1, `design/flows/` (đặc biệt F1, F4, F5, F7, F9, F11, F12), `design/screens/archive.md`, `capsule-detail.md`

## Mục lục

1. [Tổng quan & thuật ngữ](#1-tổng-quan--thuật-ngữ)
2. [Sơ đồ quan hệ thực thể](#2-sơ-đồ-quan-hệ-thực-thể)
3. [Đặc tả từng bảng](#3-đặc-tả-từng-bảng)
4. [SQL lược đồ phiên bản 1](#4-sql-lược-đồ-phiên-bản-1)
5. [Truy vấn chính theo luồng](#5-truy-vấn-chính-theo-luồng)
6. [Chiến lược nâng cấp lược đồ (migration)](#6-chiến-lược-nâng-cấp-lược-đồ-migration)
7. [Ánh xạ kiểu TypeScript (mẫu)](#7-ánh-xạ-kiểu-typescript-mẫu)
8. [Đối chiếu tiêu chí nghiệm thu](#8-đối-chiếu-tiêu-chí-nghiệm-thu)
9. [Giả định & quyết định đã chốt](#9-giả-định--quyết-định-đã-chốt)

---

## 1. Tổng quan & thuật ngữ

FutureBoxes lưu toàn bộ dữ liệu trên máy (không máy chủ, không tài khoản) trong **một** tệp SQLite `futureboxes.db`, mở bằng `expo-sqlite` (Expo SDK 58, gói `expo-sqlite` 58.0.18, kèm sẵn SQLite **3.53.3**). Ảnh nằm trong hệ thống tệp, cơ sở dữ liệu chỉ giữ đường dẫn tương đối.

| Bảng | Vai trò |
|------|---------|
| `capsules` | Mỗi dòng là một hộp thời gian: loại, nội dung, câu hỏi, thời điểm mở, trạng thái, câu trả lời, mã thông báo. |
| `capsule_photos` | 0–3 ảnh của một hộp (đường dẫn tương đối, kích thước, thứ tự). |
| `app_settings` | Cài đặt dạng khóa–giá trị của ứng dụng (cờ đã xem giới thiệu, đã hiện màn giải thích quyền thông báo). |

Không có bảng bản nháp (AC 4.9), không có bảng người dùng (C5).

### Thuật ngữ

| Thuật ngữ | Giải thích | Ví dụ trong FutureBoxes |
|-----------|-----------|--------------------------|
| ERD (sơ đồ quan hệ thực thể) | Hình vẽ các bảng, các cột và cách các bảng liên kết với nhau. | Một `capsules` có 0–3 `capsule_photos`. |
| Bảng / dòng / cột | Bảng là tập dữ liệu cùng loại; mỗi dòng là một bản ghi; mỗi cột là một thuộc tính. | Dòng của hộp "Giảm 3 kg"; cột `unlock_at` là thời điểm mở. |
| Khóa chính (PK) | Cột định danh duy nhất mỗi dòng, không trùng, không rỗng. | `capsules.id` = `"3f2a…-…"` (UUID). |
| Khóa ngoại (FK) | Cột trỏ tới khóa chính của bảng khác, đảm bảo không trỏ tới dòng không tồn tại. | `capsule_photos.capsule_id` trỏ tới `capsules.id`. |
| `ON DELETE CASCADE` | Khi xóa dòng cha thì tự xóa các dòng con. | Xóa hộp → các dòng ảnh của hộp tự mất. |
| Ràng buộc (`CHECK`, `NOT NULL`, `UNIQUE`) | Quy tắc cơ sở dữ liệu tự kiểm tra mỗi khi ghi; vi phạm thì từ chối ghi. | `type` chỉ được là 1 trong 4 giá trị; ghi `'love'` bị từ chối. |
| `NULL` | "Không có giá trị". Khác với chuỗi rỗng hay số 0. | Hộp Kỷ niệm có `reflection_question = NULL`. |
| Chỉ mục (index) | Cấu trúc phụ giúp tìm/sắp xếp nhanh mà không phải đọc cả bảng, giống mục lục cuối sách. | Chỉ mục theo `unlock_at` để lấy 6 hộp gần nhất cho màn hình Chính. |
| Chỉ mục một phần (partial index) | Chỉ mục chỉ chứa các dòng thỏa điều kiện `WHERE`, nhỏ và nhanh hơn. | Chỉ mục Lưu trữ chỉ chứa hộp `opened`. |
| Bảng `STRICT` | Chế độ SQLite bắt buộc giá trị đúng kiểu đã khai báo (mặc định SQLite cho phép lưu chữ vào cột số). | Ghi `'abc'` vào `created_at INTEGER` bị từ chối. |
| Bộ kích hoạt (trigger) | Đoạn SQL tự chạy trước/sau khi ghi để chặn hoặc bổ sung thao tác. | Chặn `DELETE` hộp chưa `opened` (AC 5.3). |
| Giao dịch (transaction) | Nhóm thao tác ghi thành công tất cả hoặc không ghi gì. | Lưu hộp + 3 ảnh; ảnh thứ 3 lỗi thì không có gì được lưu. |
| Hoàn tác (rollback) | Hủy toàn bộ thay đổi của giao dịch lỗi. | Nâng cấp lược đồ lỗi → dữ liệu trở lại như trước. |
| Nâng cấp lược đồ (migration) | Thay đổi cấu trúc bảng khi cập nhật ứng dụng mà giữ nguyên dữ liệu cũ. | Bản 1.1 thêm cột `title`; hộp tạo ở bản 1.0 vẫn còn. |
| `PRAGMA user_version` | Số nguyên lưu trong tệp cơ sở dữ liệu, dùng để ghi "lược đồ đang ở phiên bản mấy". | Tệp mới tạo có `user_version = 0`; sau bước 1 là `1`. |
| WAL (ghi nhật ký trước) | Chế độ ghi của SQLite: thay đổi ghi vào tệp nhật ký rồi mới gộp vào tệp chính; đọc và ghi ít chặn nhau, an toàn khi tắt đột ngột. | Đang ghi câu trả lời mà ứng dụng bị tắt → lần sau mở dữ liệu vẫn nhất quán. |
| Phân trang theo con trỏ (keyset) | Lấy trang kế tiếp bằng cách "lấy các dòng đứng sau dòng cuối của trang trước", thay vì bỏ qua N dòng (`OFFSET`). | Trang 2 của Lưu trữ = các hộp có `(opened_at, created_at, id)` nhỏ hơn hộp cuối trang 1. |
| Epoch ms (UTC) | Số mili giây kể từ 00:00 01/01/1970 giờ UTC; không phụ thuộc múi giờ. | `1764547200000` = 01/12/2025 00:00 UTC. |

---

## 2. Sơ đồ quan hệ thực thể

```mermaid
erDiagram
    capsules ||--o{ capsule_photos : "có 0 đến 3 ảnh"
    capsules {
        TEXT id PK "UUID v4, cũng là tên thư mục ảnh"
        TEXT type "emotion, goal, memory, decision"
        TEXT status "locked, ready, opened"
        TEXT content "1 đến 2000 ký tự, bắt buộc"
        TEXT reflection_question "NULL khi là Kỷ niệm"
        INTEGER reflection_answer "NULL, 0 hoặc 1, 1 đến 5 theo loại"
        INTEGER created_at "epoch ms, lúc khóa"
        INTEGER unlock_at "epoch ms, lớn hơn created_at"
        INTEGER opened_at "epoch ms, NULL cho tới khi opened"
        TEXT notification_id "NULL khi chưa đặt lịch"
    }
    capsule_photos {
        INTEGER id PK
        TEXT capsule_id FK "ON DELETE CASCADE"
        INTEGER position "0 đến 2, duy nhất trong hộp"
        TEXT relative_path UK "capsules/id/photo-n.jpg"
        INTEGER width "px, tối đa 2048"
        INTEGER height "px, tối đa 2048"
    }
    app_settings {
        TEXT key PK "vd onboarding_completed"
        TEXT value
        INTEGER updated_at "epoch ms"
    }
```

`app_settings` độc lập, không liên kết với bảng nào.

### Vòng đời trạng thái được cơ sở dữ liệu bảo vệ

```mermaid
stateDiagram-v2
    [*] --> locked: F5 khóa hộp, INSERT
    locked --> ready: now lớn hơn hoặc bằng unlock_at, F1 F6 F7
    locked --> opened: F9 khi DB chưa kịp ghi ready
    ready --> opened: F9 Hoàn tất hoặc Kỷ niệm Tiếp tục
    opened --> [*]: F12 xóa
```

Mọi chiều khác (vd. `ready` → `locked`, `opened` → `ready`) bị bộ kích hoạt `trg_capsules_status_forward` từ chối.

---

## 3. Đặc tả từng bảng

### 3.1 `capsules`

| Cột | Kiểu | NULL | Mặc định | Ràng buộc / ý nghĩa |
|-----|------|------|----------|---------------------|
| `id` | TEXT | NOT NULL | – | PK. UUID v4 do ứng dụng tạo **trước** khi lưu ảnh (F5: "Tạo mã định danh hộp"), vì thư mục ảnh mang tên này. `CHECK length(id) = 36`. |
| `type` | TEXT | NOT NULL | – | `CHECK type IN ('emotion','goal','memory','decision')`. |
| `status` | TEXT | NOT NULL | `'locked'` | `CHECK status IN ('locked','ready','opened')`. Chỉ đi tiến (trigger). |
| `content` | TEXT | NOT NULL | – | Không rỗng sau khi bỏ khoảng trắng/xuống dòng hai đầu. Giới hạn 2000 ký tự **hiển thị** do ứng dụng kiểm tra; CSDL đặt trần an toàn 20000 điểm mã (xem 3.4). |
| `reflection_question` | TEXT | NULL | – | Kỷ niệm: bắt buộc `NULL`; loại khác: bắt buộc có, không rỗng. Giới hạn 200 ký tự do ứng dụng kiểm tra; trần an toàn 2000. |
| `reflection_answer` | INTEGER | NULL | – | Chỉ có giá trị khi `status = 'opened'`. Cảm xúc/Mục tiêu: `1` = Có, `0` = Không. Quyết định: `1`–`5`. Kỷ niệm: luôn `NULL`. Ghi một lần, không sửa (AC 9.5, 11.7). |
| `created_at` | INTEGER | NOT NULL | – | Epoch ms, thời điểm khóa thành công (hiển thị "Tạo ngày …"). |
| `unlock_at` | INTEGER | NOT NULL | – | Epoch ms. `CHECK unlock_at > created_at` và `unlock_at <= created_at + 3654 ngày` (trần an toàn của "tối đa 10 năm"). Không sửa được. |
| `opened_at` | INTEGER | NULL | – | Epoch ms, thời điểm ghi nhận mở. `CHECK (status = 'opened') = (opened_at IS NOT NULL)`. |
| `notification_id` | TEXT | NULL | – | Định danh thông báo đã hẹn (`capsule-<id>`). `NULL` = chưa đặt lịch được (không có quyền, lỗi, vượt giới hạn 64); F1 đối soát dựa vào cột này. |

**Ràng buộc liên cột** (khai báo cấp bảng): loại ↔ câu hỏi; trạng thái ↔ `opened_at`; câu trả lời đúng kiểu theo loại và chỉ có khi `opened`. Lưu ý: `CHECK` trong SQLite **cho qua** khi biểu thức ra `NULL`, nên điều kiện câu trả lời viết rõ `reflection_answer IS NOT NULL AND …` và có `ELSE 0`.

**Bộ kích hoạt** (chốt chặn cuối, phòng lỗi lập trình):

| Trigger | Chặn | AC |
|---------|------|----|
| `trg_capsules_immutable` | Sửa `id`, `type`, `content`, `reflection_question`, `created_at`, `unlock_at` | 5.2 |
| `trg_capsules_status_forward` | Trạng thái đi lùi | 6.4, 10.7 |
| `trg_capsules_answer_once` | Sửa `reflection_answer`/`opened_at` sau khi đã `opened` | 9.5, 11.7 |
| `trg_capsules_delete_only_opened` | Xóa hộp chưa `opened` | 5.3, 12.1 |

Sau khi `opened`, cột duy nhất còn sửa được là `notification_id` (đặt về `NULL` khi dọn thông báo).

### 3.2 `capsule_photos`

| Cột | Kiểu | NULL | Ràng buộc / ý nghĩa |
|-----|------|------|---------------------|
| `id` | INTEGER | NOT NULL | PK (rowid tự tăng). |
| `capsule_id` | TEXT | NOT NULL | FK → `capsules.id`, `ON DELETE CASCADE`. |
| `position` | INTEGER | NOT NULL | `CHECK 0..2` + `UNIQUE (capsule_id, position)` ⇒ **tối đa 3 ảnh/hộp** (ảnh thứ 4 không có vị trí hợp lệ). Thứ tự hiển thị. |
| `relative_path` | TEXT | NOT NULL | `UNIQUE`. Phải bắt đầu bằng `capsules/<capsule_id>/`, không chứa `..` ⇒ không thể lưu đường dẫn tuyệt đối hay `file://`. Ví dụ `capsules/3f2a…/photo-0.jpg`. |
| `width`, `height` | INTEGER | NOT NULL | Kích thước sau nén, `1..2048` (AC 4.2). Dùng để dựng khung ảnh đúng tỉ lệ trước khi tải ảnh (không giật bố cục). |

**Bộ kích hoạt:** `trg_photos_insert_only_locked` (chỉ thêm ảnh vào hộp vừa tạo, đang `locked`, tức là trong giao dịch khóa), `trg_photos_immutable` (không sửa), `trg_photos_delete_only_opened` (không xóa ảnh của hộp chưa mở; vẫn cho xóa khi hộp cha đã mất, để `CASCADE` chạy được).

### 3.3 `app_settings`

| Cột | Kiểu | NULL | Ràng buộc / ý nghĩa |
|-----|------|------|---------------------|
| `key` | TEXT | NOT NULL | PK, 1–64 ký tự. Danh sách khóa hợp lệ quản lý bằng kiểu TypeScript (không dùng `CHECK` để thêm khóa mới không cần dựng lại bảng). |
| `value` | TEXT | NOT NULL | Chuỗi; cờ dùng `'1'`. Đối tượng phức tạp thì lưu JSON. |
| `updated_at` | INTEGER | NOT NULL | Epoch ms lần ghi cuối. |

Khai báo `STRICT, WITHOUT ROWID` (bảng nhỏ, tra theo khóa chính).

| Khóa (v1) | Giá trị | Ghi khi | Đọc khi |
|-----------|---------|---------|---------|
| `onboarding_completed` | `'1'` | Chạm "Bỏ qua" hoặc "Bắt đầu" ở F13 | F1 quyết định điều hướng (AC 13.1, 13.4). Không có dòng = chưa xem. |
| `notification_primer_shown` | `'1'` | Ngay khi hiện màn giải thích quyền thông báo (F5, `notification-primer.md`) | F5: chỉ hiện màn giải thích khi quyền "chưa hỏi" **và** chưa có khóa này (GĐ5.3, "tối đa một lần cho cả đời ứng dụng"). |

Trạng thái quyền thông báo **không** lưu trong CSDL: luôn hỏi hệ điều hành (người dùng có thể đổi trong Cài đặt bất kỳ lúc nào).

### 3.4 Giải thích các lựa chọn thiết kế

| # | Vấn đề | Lựa chọn | Lý do |
|---|--------|----------|-------|
| D1 | Lưu cột `status` hay chỉ tính từ thời gian? | **Lưu** `status`, nhưng giao diện luôn hiển thị theo `getStatus(capsule, now)` (README flows). | (a) AC 5.5 yêu cầu bản ghi có `status = "locked"`. (b) Chỉ mục một phần cần điều kiện cố định theo `status`. (c) Giữ `ready` khi giờ hệ thống bị chỉnh lùi (F1 E8) – điều mà tính thuần từ thời gian không làm được. Cột được đồng bộ `locked` → `ready` ở F1 (khởi động, trở lại tiền cảnh), F6 (hết đếm ngược), F7 (thông báo đến khi ở tiền cảnh). Nếu ghi `ready` lỗi (F6 E9) thì `getStatus` vẫn ra `ready` nhờ `unlock_at`, và câu lệnh ghi nhận mở (5.5) chấp nhận cả `locked` đã quá giờ. |
| D2 | Khóa chính: số tự tăng hay UUID? | **UUID v4 dạng TEXT**, tạo bằng `Crypto.randomUUID()` của `expo-crypto`. | Cần mã trước khi ghi CSDL để đặt tên thư mục ảnh (F5 chép ảnh trước, ghi CSDL sau). Không đoán được, không đụng độ khi thử lại. |
| D3 | Đường dẫn ảnh tuyệt đối hay tương đối? | **Tương đối** so với `Paths.document`: `capsules/<id>/photo-<n>.jpg`. Khi dùng: `new File(Paths.document, relative_path)`. | Trên iOS, đường dẫn thư mục ứng dụng chứa mã vùng chứa có thể **đổi sau khi cập nhật/khôi phục** ứng dụng; đường dẫn tuyệt đối cũ sẽ hỏng (vi phạm AC 1.2, 1.4). `CHECK` chặn việc vô tình lưu đường dẫn tuyệt đối. |
| D4 | `notification_id` | Đặt lịch với `identifier: 'capsule-' + id` (tùy chọn của `scheduleNotificationAsync`), lưu định danh trả về. | Định danh cố định ⇒ đặt lịch lại cùng định danh sẽ **thay** thông báo cũ thay vì tạo bản trùng; đối soát chỉ cần so tập định danh. Cột vẫn cần để phân biệt "đã hẹn thành công" với "chưa hẹn" (F1 E5, F5 E9). |
| D5 | Câu trả lời: 1 cột hay 2 cột? | **1 cột** `reflection_answer INTEGER`, ý nghĩa theo `type`, có `CHECK` theo loại. | Mỗi hộp chỉ có một câu trả lời; một cột đơn giản hơn, ràng buộc liên cột vẫn chặt. Lớp dữ liệu đổi sang kiểu TypeScript rõ nghĩa (`boolean` / `1..5`). |
| D6 | Giới hạn độ dài trong CSDL | Ứng dụng kiểm tra **chính xác** (2000/200 ký tự hiển thị); CSDL chỉ đặt **trần an toàn** = 10 lần (20000/2000). | `length()` của SQLite đếm *điểm mã Unicode*, không đếm *ký tự hiển thị*: 👨‍👩‍👧‍👦 là 1 ký tự hiển thị nhưng 7 điểm mã (đã thử: 2000 biểu tượng này = 14000). Đặt `CHECK ≤ 2000` sẽ từ chối dữ liệu hợp lệ theo F4 ("một biểu tượng cảm xúc tính là 1"). |
| D7 | `CHECK` cho `opened_at` so với `unlock_at`? | **Không** ràng buộc. | Giờ hệ thống có thể bị chỉnh lùi sau khi hộp đã `ready` (F1 E8), khi đó `opened_at < unlock_at` là hợp lệ. |
| D8 | Cờ cài đặt: `expo-sqlite/kv-store` hay bảng riêng? | **Bảng `app_settings` trong cùng tệp** `futureboxes.db`. | Một tệp, một cơ chế nâng cấp lược đồ, một điểm lỗi (F1 E1). `kv-store` dùng kho riêng. Theo GĐ1.2/GĐ1.3 của flows. |
| D9 | Ràng buộc nghiệp vụ bằng trigger | Có, làm chốt chặn cuối. | Lớp dữ liệu vẫn kiểm tra trước (`WHERE status = 'opened'`…); trigger chỉ đảm bảo lỗi lập trình không thể phá AC 5.2, 5.3, 11.7. Chi phí không đáng kể với vài trăm dòng. |
| D10 | `STRICT` | Có, cho cả 3 bảng. | SQLite đi kèm là 3.53.3 (≥ 3.37 mới có `STRICT`). Bắt lỗi ghi sai kiểu (vd. ghi `Date` thay vì số mili giây). |
| D11 | Khóa ngoại khi dùng `withExclusiveTransactionAsync` | **Không dùng** API này cho thao tác cần khóa ngoại; dùng `withTransactionAsync` + hàng đợi ghi trong lớp dữ liệu. Thao tác xóa vẫn **xóa ảnh trước, hộp sau** một cách tường minh. | Tài liệu `expo-sqlite`: `withExclusiveTransactionAsync()` mở kết nối mới nên `PRAGMA foreign_keys = ON` của kết nối gốc không áp dụng. `withTransactionAsync()` không độc quyền (truy vấn khác cùng kết nối có thể "lọt" vào giao dịch) ⇒ lớp dữ liệu phải tuần tự hóa các thao tác ghi. |

---

## 4. SQL lược đồ phiên bản 1

Toàn bộ khối dưới đây là bước nâng cấp `0 → 1`, chạy trong một giao dịch (mục 6). Đã chạy thử trên SQLite 3.53 (46/46 ca kiểm tra ràng buộc, trigger và truy vấn đều đạt). SQL và kiểm thử lưu trong repo: `design/erd/schema_v1.sql`, `design/erd/v2.sql`, `design/erd/test.mjs` (chạy `node design/erd/test.mjs`).

```sql
CREATE TABLE capsules (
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
```

**Kế hoạch truy vấn đã kiểm tra** (`EXPLAIN QUERY PLAN`):

| Truy vấn | Chỉ mục được dùng |
|----------|-------------------|
| Màn hình Chính (6 hộp + đếm tổng) | `idx_capsules_pending` (không sắp xếp tạm) |
| Đồng bộ `locked` → `ready`, đối soát | `idx_capsules_locked` (tìm theo khoảng `unlock_at`) |
| Lưu trữ trang đầu / trang kế | `idx_capsules_archive` (chỉ mục bao phủ, tìm theo bộ giá trị) |
| Ảnh của một hộp | chỉ mục tự sinh của `UNIQUE (capsule_id, position)` |

Ba chỉ mục một phần là chủ ý: truy vấn phải viết **đúng** điều kiện `status` như trong chỉ mục (vd. `status IN ('locked', 'ready')`, không viết `status <> 'opened'`) thì SQLite mới dùng được.

---

## 5. Truy vấn chính theo luồng

Quy ước: tham số có tên dạng `$ten` (hỗ trợ trong `runAsync`/`getAllAsync`), **không bao giờ** ghép chuỗi giá trị vào SQL. `$now` = `Date.now()` lấy **một lần** cho mỗi thao tác.

### 5.1 Khởi động (F1)

```sql
-- Sau khi mở CSDL, NGOÀI giao dịch (cài đặt theo từng kết nối)
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA user_version;            -- đọc phiên bản lược đồ, xem mục 6

-- Đồng bộ trạng thái (cũng chạy mỗi khi trở lại tiền cảnh)
UPDATE capsules SET status = 'ready'
 WHERE status = 'locked' AND unlock_at <= $now;

-- Cờ giới thiệu (không có dòng = chưa xem)
SELECT value FROM app_settings WHERE key = 'onboarding_completed';
```

**Dọn thư mục ảnh thừa** (chạy nền, lỗi thì bỏ qua): lấy `SELECT id FROM capsules`, liệt kê `new Directory(Paths.document, 'capsules').list()`, xóa (`.delete()`) các thư mục có tên không nằm trong tập `id` **và không nằm trong tập hộp đang được lưu** (lớp dữ liệu giữ tập này trong bộ nhớ trong lúc F5 chạy, tránh xóa nhầm ảnh vừa chép của hộp chưa kịp ghi CSDL – xem Q3).

### 5.2 Tạo + khóa hộp (F5)

Thứ tự: tạo `id` → nén và lưu ảnh vào `capsules/<id>/` → **một giao dịch** ghi hộp + ảnh → đặt lịch thông báo → cập nhật `notification_id`.

```sql
-- Trong db.withTransactionAsync(...)
INSERT INTO capsules (id, type, status, content, reflection_question, created_at, unlock_at)
VALUES ($id, $type, 'locked', $content, $question, $now, $unlockAt);
-- $question = NULL với memory; ứng dụng đã kiểm tra lại $unlockAt > $now (F5 bước 2)

INSERT INTO capsule_photos (capsule_id, position, relative_path, width, height)
VALUES ($id, $position, $relativePath, $width, $height);   -- lặp 0..2 lần nữa

-- Sau khi scheduleNotificationAsync({ identifier: 'capsule-' + id, ... }) thành công
UPDATE capsules SET notification_id = $notificationId
 WHERE id = $id AND status = 'locked';
```

Giao dịch lỗi → hoàn tác + xóa thư mục `capsules/<id>/` (F5 E4). Ứng dụng tắt giữa chừng → thư mục thừa do F1 dọn (F5 E5), hoặc hộp thiếu `notification_id` do F1 đối soát (F5 E6).

### 5.3 Màn hình Chính (F2)

```sql
-- Chỉ lấy cột cần cho thẻ; KHÔNG lấy content/ảnh của hộp chưa mở (AC 2.6, 5.1)
SELECT id, type, status, unlock_at, created_at
  FROM capsules
 WHERE status IN ('locked', 'ready')
 ORDER BY unlock_at ASC, created_at ASC, id ASC
 LIMIT 6;

SELECT COUNT(*) AS total FROM capsules WHERE status IN ('locked', 'ready');
-- "và N hộp khác đang chờ" với N = total - 6 khi total > 6 (AC 2.1)
-- total = 0 và không có lỗi → trạng thái trống (AC 14.1)
```

Nhãn "Sẵn sàng mở" tính bằng `getStatus(row, now)`; hộp `ready` tự đứng đầu vì `unlock_at` đã qua.

### 5.4 Mở hộp (F8) và chạm thông báo (F7)

```sql
-- Đọc trạng thái để điều hướng (F7) hoặc kiểm tra trước khi hiện nội dung (F8)
SELECT id, type, status, unlock_at, opened_at FROM capsules WHERE id = $id;
-- Không có dòng → "Hộp này không còn tồn tại" (F7 E2)

-- Nội dung đầy đủ: chỉ gọi khi getStatus(...) là 'ready' hoặc 'opened'
SELECT * FROM capsules WHERE id = $id;
SELECT id, position, relative_path, width, height
  FROM capsule_photos WHERE capsule_id = $id ORDER BY position;

-- Thông báo đến khi ứng dụng ở tiền cảnh (F7)
UPDATE capsules SET status = 'ready'
 WHERE id = $id AND status = 'locked' AND unlock_at <= $now;
```

Việc "đã xử lý phản hồi thông báo" (F7 E5) **không** lưu CSDL: giữ trong bộ nhớ và gọi `clearLastNotificationResponseAsync()` sau khi xử lý.

### 5.5 Ghi nhận mở + câu trả lời (F9)

Một câu lệnh duy nhất (SQLite tự coi là một giao dịch), ghi đồng thời `status`, `opened_at`, `reflection_answer` (AC 9.5, 10.7):

```sql
UPDATE capsules
   SET status = 'opened', opened_at = $now, reflection_answer = $answer
 WHERE id = $id
   AND (status = 'ready' OR (status = 'locked' AND unlock_at <= $now));
-- $answer: emotion/goal → 1 (Có) | 0 (Không); decision → 1..5; memory → NULL
```

Kiểm tra `changes`: `1` → phát hiệu ứng; `0` → hộp đã `opened` hoặc chưa tới giờ → không phát hiệu ứng, đọc lại trạng thái và điều hướng theo F8 (vd. đã `opened` thì vào Chi tiết). Lỗi ghi → giữ lựa chọn, nút "Thử lại" (F9 E6). Bấm hai lần (F9 E7): lần hai trả `changes = 0`, không ghi đè vì `trg_capsules_answer_once`.

### 5.6 Lưu trữ theo trang (F11)

Trang 20 hộp, sắp `opened_at` giảm dần, trùng thì `created_at` giảm dần (F11 E5), cuối cùng `id` để thứ tự luôn xác định. Dùng **con trỏ** thay vì `OFFSET`: không phải đọc lại các dòng đã bỏ qua, và không lặp/sót dòng khi người dùng xóa một hộp giữa hai lần tải.

```sql
-- Trang đầu: lấy 21 dòng; có dòng thứ 21 nghĩa là còn trang sau (bỏ dòng đó khi hiển thị)
SELECT id, type, created_at, opened_at, reflection_answer,
       substr(ltrim(content, char(32, 9, 10, 13)), 1, 160) AS preview
  FROM capsules
 WHERE status = 'opened'
 ORDER BY opened_at DESC, created_at DESC, id DESC
 LIMIT 21;

-- Trang kế: con trỏ = (opened_at, created_at, id) của dòng cuối trang trước
SELECT id, type, created_at, opened_at, reflection_answer,
       substr(ltrim(content, char(32, 9, 10, 13)), 1, 160) AS preview
  FROM capsules
 WHERE status = 'opened'
   AND (opened_at, created_at, id) < ($cursorOpenedAt, $cursorCreatedAt, $cursorId)
 ORDER BY opened_at DESC, created_at DESC, id DESC
 LIMIT 21;
```

`preview` chỉ lấy 160 điểm mã đầu (đủ cho 2 dòng, AC 11.3); giao diện tự cắt và thêm "…". Trang đầu rỗng → trạng thái trống (AC 14.2). Chi tiết dùng các truy vấn ở 5.4.

### 5.7 Xóa hộp đã mở (F12)

```sql
-- Đọc trước để biết notification_id cần hủy
SELECT status, notification_id FROM capsules WHERE id = $id;

-- Trong db.withTransactionAsync(...): xóa ảnh trước, hộp sau (không phụ thuộc CASCADE)
DELETE FROM capsule_photos WHERE capsule_id = $id;
DELETE FROM capsules WHERE id = $id AND status = 'opened';
-- changes = 0 → ném lỗi để hoàn tác (hộp không tồn tại hoặc chưa opened, F12 E1)
```

Sau khi giao dịch thành công: gỡ dòng khỏi danh sách → `new Directory(Paths.document, 'capsules', id).delete()` (lỗi thì bỏ qua, F1 dọn) → `cancelScheduledNotificationAsync('capsule-' + id)` và `dismissNotificationAsync(...)` với các thông báo đã hiện của hộp (tìm qua `getPresentedNotificationsAsync()`, lọc theo `data.capsuleId`).

### 5.8 Đối soát lịch thông báo (F1, chạy sau khi giao diện đã hiện)

```sql
-- Các hộp nên có thông báo: locked, chưa tới giờ, gần nhất trước, tối đa 64 (giới hạn iOS)
SELECT id, type, unlock_at, notification_id
  FROM capsules
 WHERE status = 'locked' AND unlock_at > $now
 ORDER BY unlock_at ASC
 LIMIT 64;

-- Ghi định danh cho từng hộp vừa được đặt lịch lại
UPDATE capsules SET notification_id = $notificationId
 WHERE id = $id AND status = 'locked';

-- Xóa định danh của các hộp locked nằm ngoài danh sách mục tiêu (bị đẩy ra do giới hạn 64)
UPDATE capsules SET notification_id = NULL
 WHERE status = 'locked' AND notification_id IS NOT NULL
   AND id NOT IN (SELECT value FROM json_each($targetIdsJson));
```

Thuật toán: (1) không có quyền → dừng; (2) `getAllScheduledNotificationsAsync()`, giữ các yêu cầu có `identifier` bắt đầu bằng `capsule-`; (3) định danh đã hẹn nhưng không thuộc danh sách mục tiêu → `cancelScheduledNotificationAsync`; (4) hộp mục tiêu chưa có trong danh sách đã hẹn → `scheduleNotificationAsync` (trigger `SchedulableTriggerInputTypes.DATE`, `date: unlock_at`, `data: { capsuleId }`) rồi ghi `notification_id`; (5) chạy câu lệnh cuối. Mỗi bước độc lập, lỗi ở một hộp không chặn hộp khác.

### 5.9 Cài đặt (F13, F5)

```sql
INSERT INTO app_settings (key, value, updated_at)
VALUES ($key, $value, $now)
ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;
```

---

## 6. Chiến lược nâng cấp lược đồ (migration)

### 6.1 Nguyên tắc

1. **Phiên bản = `PRAGMA user_version`.** Tệp mới: `0`. Mỗi bước nâng cấp đưa lên đúng 1 phiên bản. Hằng `SCHEMA_VERSION` trong mã = phiên bản mới nhất ứng dụng hiểu.
2. **Mảng bước tuần tự, chỉ thêm, không sửa.** Bước đã phát hành không bao giờ được sửa nội dung (máy người dùng đã chạy nó); muốn đổi thì thêm bước mới.
3. **Mỗi bước một giao dịch**, gồm cả câu `PRAGMA user_version = n` ⇒ lỗi giữa chừng thì cả thay đổi lẫn số phiên bản cùng hoàn tác (F1 E2); lần mở sau chạy tiếp từ bước lỗi.
4. **Cài đặt kết nối ngoài giao dịch:** `PRAGMA journal_mode = WAL` và `PRAGMA foreign_keys = ON` chạy trước mọi giao dịch (`foreign_keys` không có tác dụng bên trong giao dịch).
5. **Không bao giờ xóa dữ liệu người dùng** (AC 1.4): không `DROP TABLE`/`DROP COLUMN` chứa dữ liệu, không xóa tệp CSDL khi gặp lỗi (F1 E1), không hạ cấp lược đồ. Dữ liệu cũ không hợp với ràng buộc mới thì *chuyển đổi* (vd. gán giá trị mặc định), không xóa.
6. **CSDL mới hơn ứng dụng** (`user_version > SCHEMA_VERSION`, F1 E3): không mở tiếp, không sửa gì, ném `SchemaTooNewError` → màn hình khởi động hiện câu "Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục." (`launch.md`). Các lỗi khác → "Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại." + nút "Thử lại".

### 6.2 Cách mở CSDL

Đề xuất mô-đun riêng (vd. `src/db/`) dùng `openDatabaseAsync('futureboxes.db')` và giữ **một lời hứa khởi tạo dùng chung** (`dbReady`): màn hình khởi động chờ nó, nút "Thử lại" gọi lại nó, bộ xử lý chạm thông báo (F7) cũng chờ nó trước khi đọc hộp. Phương án thay thế là `<SQLiteProvider databaseName="futureboxes.db" onInit={initDatabase} onError={...}>` – `onInit` chạy xong mới dựng giao diện con; khi đó "Thử lại" phải dựng lại provider (đổi `key`). Cả hai dùng chung hàm `initDatabase` dưới đây.

### 6.3 Mẫu mã (chỉ minh họa, không tạo tệp)

```ts
import type { SQLiteDatabase } from 'expo-sqlite';

export const SCHEMA_VERSION = 2; // ví dụ sau khi có bước v2 giả định ở 6.4

type Migration = {
  version: number;                 // phiên bản ĐẠT ĐƯỢC sau bước này
  foreignKeysOff?: boolean;        // bước dựng lại bảng (6.5)
  up: (db: SQLiteDatabase) => Promise<void>;
};

const MIGRATIONS: Migration[] = [
  { version: 1, up: (db) => db.execAsync(SCHEMA_V1_SQL) },   // khối SQL mục 4
  { version: 2, up: (db) => db.execAsync(SCHEMA_V2_SQL) },   // ví dụ 6.4
];

export class SchemaTooNewError extends Error {
  constructor(public dbVersion: number) { super(`schema ${dbVersion} > ${SCHEMA_VERSION}`); }
}

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (row === null) throw new Error('cannot_read_schema_version');
  const current = row.user_version;
  if (current > SCHEMA_VERSION) throw new SchemaTooNewError(current);

  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    if (m.foreignKeysOff) await db.execAsync('PRAGMA foreign_keys = OFF;');
    try {
      // Trong onInit / dbReady chưa có truy vấn nào khác chạy song song,
      // nên withTransactionAsync an toàn và giữ được cài đặt foreign_keys.
      await db.withTransactionAsync(async () => {
        await m.up(db);
        if (m.foreignKeysOff) {
          const broken = await db.getAllAsync('PRAGMA foreign_key_check');
          if (broken.length > 0) throw new Error('foreign_key_check_failed');
        }
        await db.execAsync(`PRAGMA user_version = ${m.version}`); // số nguyên hằng, không phải dữ liệu người dùng
      });
    } finally {
      if (m.foreignKeysOff) await db.execAsync('PRAGMA foreign_keys = ON;');
    }
  }
}
```

### 6.4 Ví dụ nâng cấp v2 (giả định, KHÔNG thuộc phạm vi v1)

Giả sử bản 1.1 cho phép đặt tiêu đề tùy chọn cho hộp. Thêm cột cho phép `NULL` là thay đổi an toàn nhất: dữ liệu cũ giữ nguyên, hộp cũ có `title = NULL`.

```sql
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
```

(`DROP TRIGGER` không xóa dữ liệu. Đã chạy thử `ALTER TABLE … ADD COLUMN` + `PRAGMA user_version` trong giao dịch rồi hoàn tác: phiên bản trở về 1.)

### 6.5 Khi cần đổi `CHECK`/kiểu cột (dựng lại bảng)

SQLite không sửa được `CHECK` của cột có sẵn. Quy trình (đánh dấu `foreignKeysOff: true`): tạo `capsules_new` với lược đồ mới → `INSERT INTO capsules_new (...) SELECT ... FROM capsules` (chuyển đổi giá trị nếu cần) → `DROP TABLE capsules` → `ALTER TABLE capsules_new RENAME TO capsules` → tạo lại **toàn bộ** chỉ mục và trigger của bảng → `PRAGMA foreign_key_check` rỗng thì mới xác nhận giao dịch. So số dòng trước/sau; lệch thì ném lỗi để hoàn tác.

### 6.6 Kiểm thử bắt buộc cho mỗi bước nâng cấp

Cài mới (0 → mới nhất); nâng cấp từ từng phiên bản cũ có dữ liệu mẫu đủ 4 loại, có ảnh, đủ 3 trạng thái; bước lỗi cố ý → `user_version` và dữ liệu không đổi; `user_version` lớn hơn `SCHEMA_VERSION` → `SchemaTooNewError`.

---

## 7. Ánh xạ kiểu TypeScript (mẫu)

Chỉ là mẫu tham khảo cho agent-react; **không** tạo tệp trong `src/`. Lớp dữ liệu đọc dòng thô (tên cột `snake_case`, số nguyên) rồi đổi sang kiểu nghiệp vụ (`camelCase`, `boolean`, kiểu hợp có phân biệt). Kiểu chung của `getAllAsync<T>` chỉ mô tả hình dạng, **không** kiểm tra hay đổi kiểu dữ liệu.

```ts
export type CapsuleType = 'emotion' | 'goal' | 'memory' | 'decision';
export type CapsuleStatus = 'locked' | 'ready' | 'opened';
export type Rating = 1 | 2 | 3 | 4 | 5;
export type EpochMs = number; // mili giây kể từ mốc Unix, UTC

/** Dòng thô từ bảng capsules */
export interface CapsuleRow {
  id: string;
  type: CapsuleType;
  status: CapsuleStatus;
  content: string;
  reflection_question: string | null;
  reflection_answer: number | null;
  created_at: EpochMs;
  unlock_at: EpochMs;
  opened_at: EpochMs | null;
  notification_id: string | null;
}

export interface CapsulePhoto {
  id: number;
  capsuleId: string;
  position: 0 | 1 | 2;
  relativePath: string;   // 'capsules/<id>/photo-0.jpg'; uri = new File(Paths.document, relativePath).uri
  width: number;
  height: number;
}

interface CapsuleBase {
  id: string;
  status: CapsuleStatus;
  content: string;
  createdAt: EpochMs;
  unlockAt: EpochMs;
  openedAt: EpochMs | null;
  notificationId: string | null;
  photos: CapsulePhoto[];
}

/** Câu trả lời: null khi chưa opened */
export type Capsule =
  | (CapsuleBase & { type: 'emotion' | 'goal'; reflectionQuestion: string; reflectionAnswer: boolean | null })
  | (CapsuleBase & { type: 'decision'; reflectionQuestion: string; reflectionAnswer: Rating | null })
  | (CapsuleBase & { type: 'memory'; reflectionQuestion: null; reflectionAnswer: null });

/** Thẻ màn hình Chính: cố ý không có content/ảnh (AC 5.1) */
export interface PendingCapsuleCard {
  id: string;
  type: CapsuleType;
  status: 'locked' | 'ready';
  unlockAt: EpochMs;
  createdAt: EpochMs;
}

/** Dòng Lưu trữ */
export interface ArchiveItem {
  id: string;
  type: CapsuleType;
  createdAt: EpochMs;
  openedAt: EpochMs;
  reflectionAnswer: boolean | Rating | null;
  preview: string;
}
export type ArchiveCursor = { openedAt: EpochMs; createdAt: EpochMs; id: string };

/** Dữ liệu đầu vào khi khóa hộp (F5) */
export interface NewCapsuleInput {
  type: CapsuleType;
  content: string;
  reflectionQuestion: string | null;   // null khi memory
  unlockAt: EpochMs;
  photos: { tempUri: string }[];       // 0..3, đường dẫn tạm từ bộ chọn ảnh
}

export type AppSettingKey = 'onboarding_completed' | 'notification_primer_shown';

/** Mã hóa câu trả lời: emotion/goal true→1 false→0; decision 1..5; memory null */
export function encodeAnswer(c: Pick<Capsule, 'type'>, answer: boolean | Rating | null): number | null {
  if (c.type === 'memory') return null;
  if (c.type === 'decision') return answer as Rating;
  return answer ? 1 : 0;
}
```

Hàm thuần nên tách để kiểm thử không cần UI: `getStatus(row, now)`, `rowToCapsule(row, photos)`, `encodeAnswer`/`decodeAnswer`, `buildPhotoPath(id, position)`, `nextArchiveCursor(items)`.

---

## 8. Đối chiếu tiêu chí nghiệm thu

| AC | Nội dung rút gọn | Bảng / ràng buộc / truy vấn |
|----|------------------|-----------------------------|
| 1.1 | Lưu SQLite, còn sau khi tắt mở lại | Tệp `futureboxes.db`, WAL; 5.2 |
| 1.2 | Ảnh ở hệ thống tệp, CSDL giữ đường dẫn | `capsule_photos.relative_path` (tương đối, `CHECK` tiền tố); D3 |
| 1.3 | Ngoại tuyến hoàn toàn | Không có bảng/cột phụ thuộc mạng |
| 1.4 | Giữ dữ liệu sau cập nhật | Mục 6 (`user_version`, giao dịch, không xóa dữ liệu); D3 |
| 2.1 | Tối đa 6 hộp + "và N hộp khác" | 5.3 (`LIMIT 6` + `COUNT`), `idx_capsules_pending` |
| 2.2 | Sắp `unlock_at` tăng dần | 5.3 `ORDER BY unlock_at, created_at, id` |
| 2.3 | Hiện cả `locked` và `ready` | 5.3 `status IN ('locked','ready')` |
| 2.6, 5.1 | Hộp `locked` không lộ nội dung | 5.3 không chọn `content`; 5.4 chỉ đọc nội dung khi `getStatus` là `ready`/`opened` |
| 4.1 | Văn bản bắt buộc, ≤ 2000 | `CHECK` không rỗng + trần an toàn; giới hạn chính xác ở ứng dụng (D6, Q1) |
| 4.2 | 0–3 ảnh, nén ≤ 2048 px | `position 0..2` + `UNIQUE (capsule_id, position)`; `width/height ≤ 2048` |
| 4.4 | Câu hỏi bắt buộc trừ Kỷ niệm, ≤ 200 | `CHECK ((type='memory') = (reflection_question IS NULL))`, không rỗng; D6 |
| 4.5 | Mở sau ≥ 1 phút, ≤ 10 năm | Ứng dụng kiểm tra chính xác; CSDL: `unlock_at > created_at`, `≤ created_at + 3654 ngày` |
| 4.9 | Không lưu bản nháp | Không có bảng bản nháp |
| 5.2 | Không sửa hộp đã khóa | `trg_capsules_immutable`, `trg_photos_immutable`, `trg_photos_insert_only_locked` |
| 5.3, 12.1 | Chỉ xóa hộp `opened` | `trg_capsules_delete_only_opened`, `trg_photos_delete_only_opened`; 5.7 `AND status='opened'` |
| 5.5 | `status = 'locked'` sau khi khóa | 5.2 `INSERT ... 'locked'`; D1 |
| 5.6, 7.2 | Đặt lịch thông báo | `notification_id`; 5.2, D4 |
| 6.4 | Hết giờ → `ready` | 5.1 đồng bộ, 5.4 (tiền cảnh); `idx_capsules_locked`; `trg_capsules_status_forward` |
| 7.1 | Xin quyền (màn giải thích một lần) | `app_settings.notification_primer_shown` |
| 7.5 | Chạm thông báo mở đúng hộp | `data.capsuleId` = `capsules.id`; 5.4 |
| 7.6 | Hoạt động khi app tắt | 5.8 đối soát, `notification_id IS NULL` = cần hẹn lại |
| 7.7 | Hủy thông báo khi xóa | 5.7 hủy theo `capsule-<id>` |
| 8.1 | Chỉ mở hộp `ready` | 5.4 + `getStatus`; 5.5 điều kiện `WHERE` |
| 8.5 | Hiện ngày tạo, loại | `created_at`, `type` |
| 9.2, 9.3 | Có/Không; 1–5 | `CHECK` theo loại cho `reflection_answer` |
| 9.5, 11.7 | Lưu câu trả lời, không sửa được | 5.5; `trg_capsules_answer_once` |
| 10.7 | `opened` + `opened_at` + câu trả lời trước hiệu ứng | 5.5 (một câu lệnh); `CHECK (status='opened') = (opened_at IS NOT NULL)` |
| 11.1, 11.2 | Mọi hộp `opened`, mới nhất trước | 5.6, `idx_capsules_archive` |
| 11.3 | Loại, ngày tạo, ngày mở, đoạn đầu | 5.6 `type, created_at, opened_at, preview` |
| 11.5 | Hiện câu trả lời | `reflection_answer` + `reflection_question` |
| 11.6 | Cuộn được khi nhiều hộp | 5.6 phân trang con trỏ, 20 hộp/trang |
| 12.3 | Xóa bản ghi và ảnh | 5.7 (giao dịch + `CASCADE` dự phòng + xóa thư mục); F1 dọn thư mục thừa |
| 12.4 | Gỡ khỏi danh sách | 5.7 `changes = 1` → gỡ dòng; con trỏ không bị lệch |
| 13.1, 13.4 | Giới thiệu lần đầu, không hiện lại | `app_settings.onboarding_completed`; 5.1, 5.9 |
| 14.1, 14.2 | Trạng thái trống | 5.3 `total = 0`; 5.6 trang đầu rỗng |

---

## 9. Giả định & quyết định đã chốt

### 9.1 Giả định

| # | Giả định |
|---|----------|
| ERD-A1 | `created_at` = thời điểm khóa thành công (lúc ghi CSDL ở F5), không phải lúc mở biểu mẫu. |
| ERD-A2 | Thứ tự phụ khi trùng thời điểm: màn hình Chính `created_at` rồi `id` (tăng dần); Lưu trữ `created_at` rồi `id` (giảm dần, khớp F11 E5). |
| ERD-A3 | Giới hạn 64 thông báo chờ áp dụng chung cho iOS và Android cho đơn giản (Android cho phép nhiều hơn). |
| ERD-A4 | Không lưu dung lượng tệp ảnh; cảnh báo bộ nhớ (PRD 5.4) dựa vào lỗi ghi tệp thực tế (F5 E2). |
| ERD-A5 | Tên tệp ảnh `photo-<position>.jpg`; luôn JPEG sau nén (F5 bước 3). |

### 9.2 Quyết định đã chốt (2026-11-30)

Người dùng đã duyệt ERD và chấp nhận toàn bộ đề xuất Q1–Q7.

| # | Vấn đề | Quyết định | Tài liệu ảnh hưởng |
|---|--------|---------|--------------------|
| Q1 | Cách đếm "2000 ký tự" / "200 ký tự". F4 chốt đếm theo ký tự hiển thị (biểu tượng cảm xúc = 1). Lưu ý thêm: thuộc tính `maxLength` của ô nhập trong React Native đếm theo đơn vị UTF-16 (😀 = 2), nên không dùng trực tiếp được cho quy tắc này. | Giữ quy tắc F4; ứng dụng đếm bằng hàm tách ký tự hiển thị (kiểm tra `Intl.Segmenter` trên Hermes ở giai đoạn Lập trình, nếu không có thì dùng thư viện nhỏ); CSDL giữ trần an toàn 10 lần (D6). | F4 (ghi chú cài đặt), không đổi PRD |
| Q2 | CSDL **bắt buộc** hộp `opened` loại Cảm xúc/Mục tiêu/Quyết định phải có câu trả lời, và loại đó phải có câu hỏi. Như vậy F11 E9 / `capsule-detail.md` "Chưa có câu trả lời" và F9 E10 "câu hỏi rỗng do dữ liệu cũ" không thể xảy ra ở v1. | Giữ ràng buộc chặt; vẫn giữ giao diện dự phòng (vô hại) nhưng ghi chú trong flows là "không xảy ra với lược đồ v1, chỉ phòng dữ liệu hỏng". | F9 E10, F11 E9 (đã ghi chú), `capsule-detail.md`, `archive.md` |
| Q3 | Dọn thư mục ảnh thừa ở F1 chạy nền **song song** với thao tác người dùng; nếu người dùng khóa hộp đúng lúc đó, thư mục ảnh vừa chép (chưa có bản ghi) có thể bị xóa nhầm. | Lớp dữ liệu giữ tập `id` đang lưu trong bộ nhớ, bước dọn bỏ qua các `id` này (đã ghi ở 5.1). Bổ sung một dòng trường hợp biên vào F1. | F1 (bước 4 và E14, đã bổ sung) |
| Q4 | Định danh thông báo cố định `capsule-<id>` thay vì định danh ngẫu nhiên do hệ thống cấp. | Chấp nhận (D4): đặt lịch lại không tạo thông báo trùng, đối soát và hủy đơn giản. | F1, F5, F12 (chỉ là chi tiết cài đặt) |
| Q5 | Cần thêm gói `expo-crypto` để tạo UUID (`Crypto.randomUUID()`); gói hiện chưa có trong `package.json`. | Cài bằng `npx expo install expo-crypto` ở đầu giai đoạn Lập trình (gói chính thức của Expo). | `package.json` |
| Q6 | PRD AC 9.5 gọi trường là `reflectionAnswer`; cột CSDL là `reflection_answer` (tên trong mã TypeScript vẫn là `reflectionAnswer`). AC 5.5 ghi `status = "locked"` khớp cột `status`. | Không cần sửa PRD; ghi nhận quy ước `snake_case` trong CSDL ↔ `camelCase` trong mã. | – |
| Q7 | Lưu lựa chọn mở CSDL: mô-đun riêng với `openDatabaseAsync` hay `SQLiteProvider`. | Mô-đun riêng + lời hứa `dbReady` dùng chung (6.2), vì F7 cần chờ CSDL ngoài cây giao diện và nút "Thử lại" đơn giản hơn. agent-react vẫn quyết định cuối khi lập trình. | – |

---

*Hết tài liệu*
