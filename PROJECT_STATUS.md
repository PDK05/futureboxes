# Project Status — FutureBoxes

## 0. Setup
- [x] MCP context7 (user scope)
- [x] MCP maestro (`.mcp.json`)
- [x] MCP stitch (`.mcp.json`, key từ `STITCH_API_KEY`): kết nối OK
- [x] MCP Expo (plugin): đã đăng nhập, kết nối OK
- [x] Skills: vercel-react-native-skills, react-native-testing, ui-ux-pro-max (`.claude/skills/`), Expo (plugin `expo@claude-plugins-official`)
- [x] Tools: Node 26, Maestro CLI 2.12.1, adb, emulator `FutureBoxes_Pixel7`, Expo Go
- [x] Scaffold Expo SDK 58 + TypeScript; app chạy được trên emulator và điện thoại thật (Expo Go qua Wi‑Fi)
- [x] Thư viện: expo-sqlite, expo-notifications, expo-image-picker, expo-file-system, expo-haptics, Reanimated (có sẵn); jest-expo + RNTL
- [x] Jest smoke test pass
- [x] Maestro smoke test (`.maestro/smoke.yaml`) pass 2 lần liên tiếp trên `FutureBoxes_Pixel7` (dùng `stopApp: false` để tránh lỗi "device offline", issue #3451)
- [x] Cập nhật mục "Lệnh thường dùng" trong CLAUDE.md

## 1. Requirement
- [x] PRD.md

## 2. Design
- [x] 2.1 Activity flows (`design/flows/`, 13 tệp) — PRD cập nhật v1.1 + dịch sang tiếng Việt (2026-11-29)
- [x] 2.2 Screen descriptions (`design/screens/`, 19 màn hình/lớp phủ + README) — duyệt 2026-11-29
- [x] 2.3 Thiết kế Google Stitch (`design/design-rules.md`, `design/stitch/`): phong cách "Đêm sao thư thả" (tối), project `1310149186276119722`, 36 ảnh / 19 màn hình, câu chữ mới đã duyệt — duyệt 2026-11-30
- [x] 2.4 Skill UI `futureboxes-ui` (`.claude/skills/futureboxes-ui/`, SKILL.md + 6 tệp tham chiếu) — duyệt 2026-11-30
- [x] 2.5 ERD (`design/ERD.md`; SQL + kiểm thử `node design/erd/test.mjs`, 46/46 đạt) — duyệt 2026-11-30

## 3. Implement + Test
| Feature | Code | Unit/Interaction | E2E (Maestro) | Duyệt |
|---------|------|------------------|---------------|-------|
| F1 Local Data Storage | ✅ | ✅ (144 test) | – (smoke Maestro pass) | ✅ 2026-11-30 |
| F2 Home Screen | ✅ | ✅ (206 test) | ✅ (3 flow) | ✅ 2026-11-30 |
| F3 Capsule Type Selection | ✅ | ✅ (222 test) | ✅ (4 flow) | ✅ 2026-11-30 |
| F4 Create Capsule | ✅ | ✅ (324 test) | ✅ (5 flow) | ✅ duyệt trước |
| F5 Lock Capsule | ✅ | ✅ (382 test) | ✅ (6 flow) | ✅ duyệt trước |
| F6 Capsule Timer | ✅ | ✅ (414 test) | ✅ (6 flow, qua lock-capsule) | ✅ duyệt trước |
| F7 Push Notification | ✅ | ✅ (459 test) | 🟡 6 flow; chạm thông báo cần development build | ✅ duyệt trước |
| F8 Open Capsule | ✅ | ✅ (497 test) | ✅ open-capsule (cần đổi giờ emulator: `npm run test:e2e:open`) | ✅ duyệt trước |
| F9 Reflection Response | ✅ | ✅ (543 test) | ✅ open-capsule mở rộng: Mục tiêu Có, Kỷ niệm, Quyết định 4 sao (`npm run test:e2e:open`) | ✅ duyệt trước |
| F10 Celebration Effects | ✅ | ✅ (704 test) | ✅ open-capsule mở rộng: hiệu ứng chúc mừng (chạm bỏ qua và tự kết thúc), hoài niệm Kỷ niệm (`npm run test:e2e:open`) | ✅ người dùng duyệt 2026-12-02 |
| F11 Archive/History | ✅ | ✅ (634 test) | ✅ home-archive (Lưu trữ mới) + open-capsule mở rộng: Chi tiết đúng nội dung/câu trả lời, Lưu trữ thấy hộp (`npm run test:e2e:open`) | ✅ duyệt trước |
| F12 Delete Opened Capsule | ✅ | ✅ (729 test) | 🟡 phần F12 đạt trên bản tạm của open-capsule (xóa từ Chi tiết, vuốt trái, hộp cuối -> trống); bản `.maestro` cuối (sau sửa create-form, reset-to-home, open-capsule) CHƯA chạy lại trọn vẹn vì phải dừng E2E khi ổ C đầy | ✅ người dùng duyệt 2026-12-02 |
| F13 Onboarding | ✅ | ✅ (762 test) | 🟡 `.maestro/onboarding.yaml` đã viết, chưa chạy (để đợt cuối); `reset-to-home.yaml` đã thêm bước Bỏ qua giới thiệu, chưa chạy | ✅ người dùng duyệt 2026-12-02 |
| F14 Empty States | ✅ | ✅ (774 test) | ⏸ chưa chạy, để đợt cuối (`home-empty.yaml` đã mở rộng: Lưu trữ trống + nút tạo hộp) | ✅ người dùng duyệt 2026-12-02 |

## Việc để sau
- F2: tải lại ngầm (không nháy khung chờ) khi chạm hộp không còn tồn tại; nâng Toast thành thành phần dùng chung + ghi vào skill `futureboxes-ui` (cân nhắc ở F11/F12).
- Thử tay: khóa hộp có ảnh thật (kiểm tra nén + thư mục ảnh) và hộp mở sau ~2 phút (thông báo hiện đúng giờ). E2E lưới/thẻ/tấm đáy F2 đã bù bằng `lock-capsule.yaml`.
- `npx expo-doctor`: 8 gói lệch bản vá so với SDK; cân nhắc `npx expo install --fix`.

## Ghi chú duyệt
- F1–F3: người dùng duyệt từng tính năng.
- F4–F14: người dùng cho phép làm liên tục, duyệt trước ngày 2026-11-30. Các câu hỏi mở phát sinh được chọn theo đề xuất của agent và ghi lại trong báo cáo/commit của từng tính năng.
- F7: kiểm chứng chạm thông báo mở đúng hộp (app ở nền + đã tắt hẳn) cần development build (`npx expo run:android`) vì Expo Go Android sập khi chạm thông báo. Đã kiểm thật: thông báo hiện đúng giờ khi app ở nền.
- F7: Android 14+ cần quyền báo thức chính xác (`SCHEDULE_EXACT_ALARM`, đã khai báo trong app.json) — chưa có bước xin quyền trong giao diện; không có thì thông báo có thể trễ tới ~1 giờ.
- F7 E7: chạm thông báo khi đang soạn hộp hiện bỏ form không hỏi "Bỏ hộp đang soạn?".
- F8: lỗi đọc hộp (không tồn tại, DB lỗi) theo flow E3: về Màn hình Chính + thông báo ngắn (Màn hình Chính nhận `notice=error`), không dùng ErrorState + Thử lại (ErrorState trong `OpenCapsuleView` hiện không được dùng). Màn tự đánh giá `/capsule/[id]/reflect` và hiệu ứng hoài niệm (`src/features/open/nostalgia.ts`) là điểm nối giữ chỗ cho F9/F10; F9 phải ghi `opened` + gọi `cancelCapsuleNotification` khi hoàn tất.
- F8 E2E: `open-capsule.yaml` (tag `needs-clock`, bị `npm run test:e2e` bỏ qua) cần hộp đã tới giờ nên chạy qua `npm run test:e2e:open`: tạo 2 hộp "1 tuần", đẩy giờ emulator lên 8 ngày, chạy flow, luôn khôi phục giờ (finally). Flow phải dùng `launchApp: stopApp: false` + `openLink` (stopApp true làm Expo Go dừng ở màn danh sách).
- F9: `useReflect` (`src/features/reflect/use-reflect.ts`) ghi câu trả lời + `opened` + `opened_at` bằng một `openCapsule`, rồi `cancelCapsuleNotification`, rồi điểm nối F10 `playCelebrationEffect(answer)` (`src/features/reflect/celebration.ts`, hiện trống), rồi Chính > Lưu trữ > Chi tiết. F10 chỉ cần thay thân `celebration.ts`; phát hiệu ứng sau khi đã ghi nên bỏ qua/tắt app không mất dữ liệu.
- F9 quyết định: vào route `reflect` với Kỷ niệm thì chuyển về màn Mở hộp (F8 tự xử lý Kỷ niệm); hộp bị mở ở nơi khác giữa lúc đang ở màn thì không ghi đè, không phát hiệu ứng, sang Chi tiết; lỗi ghi giữ `saving` -> `error` + Thử lại và cho thoát lại. Chặn back Android/vuốt iOS khi đang ghi bằng `usePreventRemove` (expo-router).
- F9 việc để sau: (đã xong ở F11: Chi tiết thật, E2E kiểm câu trả lời). Hiệu ứng theo câu trả lời (F10) chưa có. E5/E12 (app bị tắt giữa hiệu ứng) chỉ có thể kiểm khi F10 có hiệu ứng thật.
- F11: `useArchive` (`src/features/archive/use-archive.ts`) đọc `getArchivePage` (con trỏ, trang 20), tải thêm khi cuộn, tải lại ngầm khi focus (lấy lại đủ số hộp đã tải, lỗi ngầm giữ danh sách cũ). `useCapsuleDetail` chỉ cho hộp `opened` xem; `ready`/`locked` điều hướng như F7/F8; không còn hoặc lỗi đọc -> `router.navigate('/archive', { notice: 'open-error', n })` và Lưu trữ hiện "Không mở được hộp" (E10).
- F11 quyết định: `navigateToTarget('archive-detail')` (F8 Kỷ niệm, F9, thông báo F7) thêm tham số route `entrance=celebration`; vào từ danh sách không có tham số (`list`). `CapsuleDetailView.onDelete` thành tùy chọn: không truyền thì ẩn nút "Xóa hộp" (F12 truyền vào). `ArchiveView.onDeleteRequest` cũng chưa truyền. Đã xóa `placeholder-screen.tsx` và `vi.placeholder`; dữ liệu mẫu `archive-mock.ts` đổi thành `archive-fixtures.ts` chỉ dùng cho test giao diện.
- F11 việc để sau: F12 nối `onDelete`/`onDeleteRequest` và thông báo "Đã xóa hộp" (đặt qua tham số `notice` của `/archive`, thêm giá trị mới vào `archive-notice.ts`). Chưa xem tay trên emulator với ảnh thật (hộp có 1-3 ảnh, ảnh hỏng); test ảnh mới ở mức đơn vị. Test màn hình tích hợp phải mock `PhotoViewer` (react-native-gesture-handler báo lỗi Worklets web khi đóng môi trường Jest).
- F10: `CelebrationHost` gắn một lần ở `src/app/_layout.tsx`; `showCelebration` (`src/features/celebration/celebration-store.ts`) trả `'done' | 'preempted'`. E11: `createResponseProcessor` gọi `preemptCelebration()` (gỡ lớp phủ, Promise nhận `preempted`) rồi mới điều hướng theo F7; `useReflect` và `useOpenCapsule` thấy `preempted` thì KHÔNG điều hướng sang Chi tiết. Bộ xử lý nhường một nhịp `setTimeout(0)` để `useReflect` bỏ `usePreventRemove` trước `dismissAll`. Trạng thái hiệu ứng chỉ trong bộ nhớ nên E5/E12 (tắt app giữa hiệu ứng) không phát lại.
- F10 việc để sau: bảng route `screens-map.md` của skill `futureboxes-ui` còn ghi route `capsule/[id]/celebration` (hiệu ứng thực tế là lớp phủ, không có route); sửa khi cập nhật skill. Chưa kiểm tay trên máy thật: nhịp rung, độ mượt 60 FPS, trình đọc màn hình. Chạm thông báo giữa hiệu ứng cần development build mới kiểm được trên thiết bị (đã kiểm bằng test DB thật). Khe hở nhỏ: thông báo chạm đúng lúc đang ghi (trước khi lớp phủ hiện) thì hiệu ứng vẫn phát sau đó.
- F12: `deleteCapsule` (`src/features/delete/delete-capsule.ts`) gọi `deleteCapsule` của lớp dữ liệu (F1: giao dịch xóa ảnh + hộp, từ chối hộp chưa `opened`, rồi xóa thư mục ảnh, lỗi thì bỏ qua) rồi `cancelCapsuleNotification(id, false)`. Hộp đã không còn (xóa đồng thời) coi là thành công. Dọn thư mục ảnh mồ côi lúc khởi động đã có từ F1 (`cleanOrphanPhotoDirectories`), không làm thêm. Câu hỏi mở tự chọn: không có hoàn tác/thùng rác (GĐ12.1); không xóa nhiều hộp (GĐ12.2); không chuyển tiêu điểm trợ năng về tiêu đề sau khi xóa (tài liệu không yêu cầu; hộp thoại đóng trả tiêu điểm theo hệ điều hành).
- F12 lỗi thật tìm ra khi làm E2E ổn định: (1) từ Chi tiết, `router.navigate('/archive', params)` không gỡ Chi tiết mà đẩy thêm một Lưu trữ lên trên, nút Quay lại sau đó mở lại Chi tiết của hộp đã xóa; đã sửa bằng `router.back()` + `archive-notice-store.ts` (thông báo "Đã xóa hộp" gửi qua kho nhỏ trong bộ nhớ, không qua tham số route). (2) `create-form` rớt do bàn phím Gboard tự sửa "Gui" thành "You" (emulator chậm); đổi dữ liệu nhập sang "Ban cua mot nam sau". `home-archive` rớt chỉ là dây chuyền từ `create-form` (màn hình còn mắc ở form nháp). (3) Thỉnh thoảng Expo Go khởi động nguội báo "Something went wrong" (tải gói JS quá hạn): `reset-to-home.yaml` giờ mở lại liên kết để tải lại.
- F12 BÀI HỌC khi chạy E2E: máy chủ phát triển phải chạy KHÔNG đặt `CI=1` (CI tắt theo dõi tệp của Metro, Expo Go sẽ chạy mã cũ dù đã sửa mã; nhiều lần chạy E2E ban đầu đã kiểm nhầm mã cũ). Dùng `npx expo start --port 8081 < /dev/null`.
- F12 nguyên nhân E2E F10 chập chờn: mỗi lệnh chạm của Maestro trên emulator này mất 2-4 giây (RAM máy chủ thấp, emulator dùng swap) trong khi hiệu ứng chúc mừng chỉ 2,8 giây, nên đôi khi hiệu ứng đã hết trước lệnh kiểm đầu tiên. Đã sửa `open-capsule.yaml`: chạm nút cuối màn hình theo tọa độ; lời nhắn chúc mừng/hoài niệm chỉ được kiểm khi còn thấy hiệu ứng (`runFlow when`), không thấy thì chỉ cần tới Chi tiết; ca Quyết định 4 sao không kiểm lời nhắn. Nội dung lời nhắn đã có test Jest (`celebration-*`). Hệ quả: E2E không còn buộc phải thấy lời nhắn; nếu máy nhanh hơn thì nên đổi lại thành `assertVisible`.
- F12 việc để sau (ĐÃ XỬ LÝ ở F14): E10 của `use-capsule-detail.ts` quả có cùng lỗi (1); đã đổi sang `postArchiveNotice` + `router.back()` (không có lịch sử thì `replace('/archive')`). Vuốt trái dùng tọa độ phần trăm cố định trong `open-capsule.yaml`. Chưa thử tay trên máy thật: hộp có ảnh thật rồi xóa (kiểm thư mục `capsules/<id>/` biến mất).
- F13: cờ `onboarding_completed` đọc trong `initDataLayer` (lỗi đọc coi như chưa xem), `_layout.tsx` giữ `onboardingDone` (context `useOnboarding`) và dùng `Stack.Protected`: `onboarding` chỉ khi chưa xong (`redirectTo="/"`), mọi route app chỉ khi đã xong (`redirectTo="/onboarding"`). Bỏ qua/Bắt đầu cùng gọi `finishOnboarding` (lưu cờ, lỗi lưu vẫn vào Chính, E2) rồi `markDone`: giới thiệu bị gỡ khỏi lịch sử nên Back không quay lại. Câu hỏi mở tự chọn: E3 (mở từ thông báo khi chưa xem giới thiệu) -> bỏ qua giới thiệu cho phiên này, KHÔNG ghi cờ (lần mở sau không từ thông báo vẫn hiện giới thiệu); cả khởi động lạnh (`getLastNotificationResponse`) lẫn chạm khi đang ở giới thiệu (`useBypassOnboardingOnNotification`) đều mở lớp bảo vệ trước khi observer F7 điều hướng.
- F13 việc để sau: chạy `.maestro/onboarding.yaml` và kiểm các flow cũ qua `reset-to-home.yaml` mới trên emulator; thử tay Back Android ở giới thiệu (thoát app) và mở từ thông báo cần development build.
- F14: rà soát, phần lớn đã có từ F2/F11/F12 (`EmptyState` dùng chung, Chính trống ẩn nút nổi, Lưu trữ trống). Bổ sung: (1) test `empty-state.test.tsx` (tiêu đề, nút, hình minh họa ẩn khỏi trình đọc); (2) test DB thật `src/features/empty-states/empty-states.db.test.tsx` cho chuyển trống <-> có hộp khi quay lại màn (tạo, mở, xóa) mà không tải lại tay; (3) `ArchiveView` báo trình đọc "Chưa có hộp nào được mở" khi xóa hộp cuối (archive.md mục 7; F12 đã ghi là chưa làm). Câu hỏi mở tự chọn: dùng `announceForAccessibility` (cùng cách "Một hộp đã sẵn sàng") thay vì dời tiêu điểm; không báo khi vào thẳng trạng thái trống.
- F14 lỗi E10 (nghi ngờ từ F11/F12): XÁC NHẬN. Chi tiết luôn nằm trên Lưu trữ (mở từ danh sách hoặc `navigateToTarget('archive-detail')` đẩy `/archive` trước), nên `router.navigate('/archive', params)` đẩy thêm một Lưu trữ như lỗi F12. Đã sửa: gửi "Không mở được hộp" qua `archive-notice-store`, rồi `router.back()`. Tham số route `notice=open-error` vẫn được `noticeFromParams` đọc nhưng không còn nơi gửi. Cùng kiểu còn lại, chưa kiểm: nhánh hộp `locked` của Chi tiết dùng `router.navigate('/', params)` về Chính (Chính luôn ở đáy ngăn xếp nên nhiều khả năng đúng, cần xem ở đợt E2E cuối).
- 2026-12-02 đợt E2E cuối: người dùng quyết định dừng, coi Jest (774 test) + E2E các đợt trước là đủ. Trạng thái thật: F1–F11 E2E đã đạt ở các đợt trước; bản `.maestro` cuối cho F12–F14 (`onboarding.yaml`, `home-empty.yaml` mở rộng, `reset-to-home.yaml` có bước Bỏ qua giới thiệu) CHƯA chạy đạt trọn vẹn. Các lần rớt đều do flow, chưa thấy lỗi app: menu nhà phát triển / nút công cụ nổi của Expo Go che chữ "Bỏ qua" và nút "Lưu trữ" ở góc phải trên. Khi chạy lại nên: chạm "Bỏ qua" lệch khỏi nút công cụ, đóng menu Expo Go cả trước và sau khi chạm, KHÔNG dùng vòng bấm Back để tìm Màn Chính (Back ở Màn Chính thoát Expo Go). Dùng development build sẽ tránh được các vấn đề của Expo Go.
