# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo **FutureBoxes**: ứng dụng mobile đa nền tảng để tạo "hộp thời gian" (capsule) gửi cho chính mình trong tương lai. Yêu cầu đầy đủ nằm trong `PRD.md` (F1–F14), còn ý tưởng gốc nằm trong `ideas.txt`.

## Trạng thái dự án

| Giai đoạn | Trạng thái |
|-----------|-----------|
| 0. Setup môi trường (skills, MCP, tools, chạy thử app Expo) | ✅ |
| 1. Requirement (`PRD.md`) | ✅ |
| 2. Design | ✅ |
| 3. Implement + Test | 🟡 đang làm F1 |

Tiến độ chi tiết (checklist từng bước Design, từng feature F1–F14) được ghi trong `PROJECT_STATUS.md`. Cập nhật file này mỗi khi xong một bước.

## Quy trình làm việc: Waterfall

Làm tuần tự từng giai đoạn. **Không bắt đầu giai đoạn sau khi người dùng chưa duyệt giai đoạn trước.** Mỗi bước con trong Design cũng cần được duyệt trước khi làm bước kế tiếp.

### 0. Setup (làm trước, một lần)
- **MCP:** context7 (tra docs Expo SDK, expo-sqlite, expo-notifications, Reanimated…), stitch (Google Stitch), Expo MCP, Maestro MCP.
- **Skills:** `vercel-react-native-skills` (best practices RN/Expo), `react-native-testing` (RNTL + Jest), `ui-ux-pro-max` (hỗ trợ agent-uiux), Expo skills.
- **CLI:** Node.js LTS, Expo CLI, Maestro CLI, Android Studio (emulator) và/hoặc Expo Go trên điện thoại.
- Khởi tạo app Expo + TypeScript bằng phiên bản SDK mới nhất (kiểm tra qua Context7, không dựa vào trí nhớ), rồi chạy thử được trên emulator hoặc thiết bị thật.
- Sau khi scaffold, bổ sung mục **Lệnh thường dùng** bên dưới.

### 1. Requirement: đã xong
`PRD.md` là nguồn sự thật. Nếu muốn đổi yêu cầu, phải hỏi người dùng rồi cập nhật PRD trước (qua **agent-ba**).

### 2. Design
| Bước | Việc | Agent | Output |
|------|------|-------|--------|
| 2.1 | Activity flows: **mỗi flow một file `.md`**, sơ đồ Mermaid, có đủ edge case và error | agent-ba | `design/flows/<Fxx>-<ten-ngan>.md` + `design/flows/README.md` (mục lục) |
| 2.2 | Screen descriptions: **mỗi screen một file `.md`** (mục đích, thành phần, tương tác, hiệu ứng, navigation, trạng thái empty/loading/error) | agent-uiux | `design/screens/<ten-screen>.md` + `design/screens/README.md` |
| 2.3 | Google Stitch: đầu vào là các file screen `.md` và bộ quy tắc thiết kế (rút ra từ slides). Chọn một design style và tạo thiết kế cho toàn bộ screens | agent-uiux | `design/design-rules.md`, `design/stitch/` (ghi project/screen ID, ảnh export) |
| 2.4 | Kết nối Stitch qua MCP, từ đó tạo **skill thiết kế UI** cho project (design tokens: màu, typography, spacing, radius, shadow; pattern component; cách lấy mockup từ Stitch) | agent-uiux | `.claude/skills/futureboxes-ui/SKILL.md` |
| 2.5 | ERD: Mermaid `erDiagram`, schema bảng SQLite (field, kiểu, ràng buộc, index), chiến lược migration | agent-ba | `design/ERD.md` |

### 3. Implement từng chức năng
Làm **một feature một lần**, theo thứ tự phụ thuộc trong PRD §2: F1 → F2, F3 → F4 → F5 → F6, F7, F8 → F9, F11 → F10, F12. F13 và F14 làm sau khi có các màn liên quan.

Với mỗi feature:
1. **Code (3.1)**
   - agent-uiux dựng UI theo screen `.md`, mockup Stitch và skill `futureboxes-ui`, dùng mock data.
   - agent-react code nghiệp vụ: storage, validation, notification, state, edge cases.
   - Tra Context7 trước khi dùng API của thư viện.
   - Áp dụng `vercel-react-native-skills`.
2. **Test (3.2)**
   - **Unit + interaction:** Jest + React Native Testing Library, theo skill `react-native-testing`. Test đặt cạnh code (`*.test.ts(x)`). Logic thuần (countdown, validate, tính trạng thái locked/ready/opened) phải tách khỏi component để test không cần UI.
   - **E2E:** Maestro, mỗi user flow chính một file YAML trong `.maestro/`. Chạy qua Maestro CLI hoặc MCP trên emulator.
   - Đối chiếu đủ acceptance criteria của feature trong PRD.
3. Test pass và người dùng duyệt thì tick feature trong `PROJECT_STATUS.md`.

## Các agent (`.claude/agents/`)
- **agent-ba:** PRD, activity flows, ERD. Trả lời câu hỏi nghiệp vụ và validation cho các agent khác.
- **agent-uiux:** screen descriptions, Stitch, skill UI, code lớp giao diện.
- **agent-react:** code nghiệp vụ React Native/Expo và viết test.

Agent chính điều phối, giữ checkpoint với người dùng và cập nhật `PROJECT_STATUS.md`.

## Ràng buộc kỹ thuật (từ PRD)
- React Native + Expo (managed workflow) + TypeScript. Hỗ trợ iOS và Android.
- **Offline hoàn toàn, không backend, không tài khoản.** Dữ liệu lưu bằng `expo-sqlite`. Ảnh (tối đa 3 ảnh/capsule) lưu vào file system, DB chỉ giữ đường dẫn.
- Trạng thái capsule: `locked` → `ready` (khi đến `unlock_at`) → `opened`. Capsule đã lock thì không xem, sửa hay xóa được. Chỉ capsule `opened` mới được xóa, khi đó xóa luôn file ảnh.
- 4 loại capsule:
  - Emotion và Goal: reflection Yes/No.
  - Memory: không có reflection.
  - Decision: rating 1–5.
- Thông báo dùng local notification (`expo-notifications`), schedule lúc lock, phải hoạt động khi app ở background hoặc bị kill. Tap thông báo thì mở đúng capsule.
- Animation dùng Reanimated: hộp đóng/mở và hiệu ứng celebration 2–3 giây, có thể skip.
- Nội dung text bắt buộc, tối đa 2000 ký tự. Thời điểm mở phải ở tương lai.

## Lệnh thường dùng
Expo SDK 58, React Native 0.88, Expo Router (routes trong `src/app/`), TypeScript 6. Quy tắc Expo chung: xem @AGENTS.md (luôn cài gói bằng `npx expo install`).

```bash
npx expo start                 # dev server (a = mở Android)
npm test                       # Jest + RNTL (preset jest-expo)
npx jest path/to/file.test.tsx # chạy 1 file test
npx jest -t "tên test"         # chạy 1 test theo tên
npx tsc --noEmit               # typecheck
npx expo lint                  # lint
npx expo-doctor                # kiểm tra cấu hình/dependency
npm run test:e2e               # Maestro qua scripts/e2e.ps1 (UTF-8, file tạm sang D:, tự dọn apk); cần dev server + emulator
```

- Emulator dùng cho dự án: **`FutureBoxes_Pixel7`** (Pixel 7, Android 36). Mở bằng `emulator -avd FutureBoxes_Pixel7`.
- Flow Maestro chạy qua Expo Go (`appId: host.exp.exponent`, `openLink: exp://10.0.2.2:8081`). Khi cần development build (thông báo, native module) thì đổi sang appId của app.
- Maestro trên Windows đọc YAML sai bảng mã (chữ tiếng Việt bị vỡ, assert lỗi). Đặt `JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8` trước khi chạy (PowerShell: `$env:JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8"`).
- Nếu Expo Go hiện bản cũ đã lưu (màn mẫu cũ), tắt hẳn rồi mở lại: `adb shell am force-stop host.exp.exponent` rồi `adb shell am start -a android.intent.action.VIEW -d exp://10.0.2.2:8081 host.exp.exponent`.
- Jest mock file `.css` qua `test/style-mock.js`.
- Template Expo đã được reset (2026-11-30): code mẫu đã xóa, tsc và lint sạch. Script `reset-project` không còn dùng.

## Cấu trúc thư mục
- `PRD.md`: yêu cầu sản phẩm
- `ideas.txt`: ý tưởng gốc
- `PROJECT_STATUS.md`: tiến độ
- `design/`: `flows/`, `screens/`, `stitch/`, `design-rules.md`, `ERD.md`, `erd/` (SQL lược đồ + kiểm thử: `node design/erd/test.mjs`)
- `.claude/agents/`: agent-ba, agent-uiux, agent-react
- `.claude/skills/`: skill UI của project (tạo ở bước 2.4)
- `.maestro/`: test E2E
- `src/`: code app (Expo Router: `src/app/`); `assets/`; `test/` (cấu hình và mock cho Jest)
- `.mcp.json`: MCP của project gồm maestro và stitch (key lấy từ biến môi trường `STITCH_API_KEY`). Plugin Expo bật trong `.claude/settings.json`
