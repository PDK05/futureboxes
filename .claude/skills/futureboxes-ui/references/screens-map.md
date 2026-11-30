# Bản đồ 19 màn hình

Ảnh nằm ở `design/stitch/screens/`. Tệp mô tả: `design/screens/<tên>.md`. Dự án Stitch `1310149186276119722`; ID bên dưới là ID màn hình cuối cùng (dùng với `get_screen`: `projects/1310149186276119722/screens/<ID>`).

Route Expo Router **chỉ là đề xuất** (routes sống trong `src/app/`; `typedRoutes` đang bật); kiểm tra docs Expo Router v58 khi dựng, nhất là cách trình bày lớp phủ (`presentation`, tấm đáy) và thay thế ngăn xếp sau khi khóa/mở hộp. Giữ nguyên quy tắc điều hướng trong `design/screens/README.md` (sơ đồ và "ghi chú về ngăn xếp điều hướng").

Kiểu trình bày đề xuất: `stack` (thường), `modal` (phủ toàn màn hình), `sheet` (tấm đáy), `dialog` (hộp thoại trong suốt), `overlay` (toàn màn hình tự kết thúc).

## Bảng ánh xạ

| # | Màn hình | Tệp `.md` | Ảnh Stitch (+ biến thể) | ID màn hình | Route đề xuất | Trình bày |
|---|----------|-----------|--------------------------|-------------|---------------|-----------|
| 1 | Chờ và lỗi khởi động | `launch.md` | `launch.png`; `launch-error.png` | `f1d680cb4cdf43e79edd64561584df7c`; `0530dbae18554bda87353d5dc1fa6e55` | `_layout.tsx` (cổng khởi động, hiện khi phông/CSDL chưa sẵn sàng) | overlay |
| 2 | Giới thiệu (4 trang) | `onboarding.md` | `onboarding-1..4.png` | trang 1 `3b14e30f41f2456eb2b4da50fd21db11`, trang 2 `8717d5f213a04f8a9c3cac368f2eced0`, trang 3 `f40d1392bbea48cc94a7870b666c255a`, trang 4 `553a17a8ee6243e28e4f887d8611f9e7` | `src/app/onboarding.tsx` | stack, không cho quay lại |
| 3 | Chính | `home.md` | `home.png`; `home-empty.png` | `ae55d40caad949a6b94697d1a170f623`; `12d4047959ee48e79b776ef16587eb30` | `src/app/index.tsx` | gốc |
| 4 | Tấm hộp đang khóa | `locked-capsule-sheet.md` | `locked-capsule-sheet.png`; `-ready.png` | `d76f2b38c86a45abb0f424d5f6e0f1e4`; `33f9ef26635343c5b79aac8d15a144ca` | `src/app/capsule/[id]/locked.tsx` | sheet |
| 5 | Chọn loại hộp | `select-type.md` | `select-type.png`; `-selected.png` | `30562b332f2c4832b1322ac8dff03dd4`; `813f70c6ae414253952529348381cc94` | `src/app/create/type.tsx` | stack, trượt từ dưới lên (`slide_from_bottom`), nút Đóng (x) |
| 6 | Tạo hộp | `create-capsule.md` | `create-capsule.png`; `-error.png` | `40a6d6515fe741edaf34e74e5ef42f58`; `422bb429ff5c4e11bef524de7ffb69e7` | `src/app/create/form.tsx` | stack |
| 7 | Chọn thời điểm mở | `unlock-time-picker.md` | `unlock-time-picker.png`; `-custom.png` | `cdfdb3ac33814499b5eaf46a3fd99762`; `f334a261a5ea48788590f118efae78ad` | `src/app/create/unlock-time.tsx` | sheet |
| 8 | Xem trước | `preview-capsule.md` | `preview-capsule.png` | `cfee117a888f4f08be5ae7fb04159e7d` | `src/app/create/preview.tsx` | stack |
| 9 | Hộp thoại "Bỏ hộp đang soạn?" | `dialog-discard-draft.md` | `dialog-discard-draft.png` | `3c22b8ba8132465aabb50972b3c369a2` | `src/app/create/discard.tsx` | dialog |
| 10 | Hộp thoại "Khóa hộp này?" | `dialog-confirm-lock.md` | `dialog-confirm-lock.png` | `57bd21c366ec4c4886b9ab5579f388d7` | `src/app/create/confirm-lock.tsx` | dialog |
| 11 | Giải thích quyền thông báo | `notification-primer.md` | `notification-primer.png` | `2ba02f2ca6b3412e8420cf8f4f28c229` | `src/app/create/notification-primer.tsx` | sheet |
| 12 | Khóa hộp (lưu và đóng) | `lock-animation.md` | `lock-animation-saving.png`; `lock-animation.png` | `4d36cfa7f8764550812325da08223ae9`; `cfdfd108387c48cba3fbba972defad41` | `src/app/create/locking.tsx` | overlay, chặn quay lại khi đang lưu |
| 13 | Mở hộp | `open-capsule.md` | `open-capsule-animation.png`; `open-capsule.png` | `3c8f6aab17a94762b9b4738fcde7b051`; `635d9a773ab447f7bfe114b985d32acb` | `src/app/capsule/[id]/open.tsx` | stack |
| 14 | Xem ảnh toàn màn hình | `photo-viewer.md` | `photo-viewer.png` | `51c29607b5ce41a29257603262dd8e1b` | `src/app/photo-viewer.tsx` (params: danh sách ảnh, chỉ số) | modal |
| 15 | Tự đánh giá | `reflection.md` | `reflection-yesno.png`; `reflection-stars.png` | `004af96406694021bab01f5c2b34c0d6`; `42286abe77f14f31ba3f155762f6b5e3` | `src/app/capsule/[id]/reflection.tsx` | stack |
| 16 | Hiệu ứng (4 biến thể) | `celebration.md` | `celebration-cheer.png`, `-neutral.png`, `-encourage.png`, `-nostalgia.png` | `d0939319763d45dea6ae7e340a70bc86`, `fadb1332ed6a496d8406d4292755f26e`, `c59ef7ae681a45eea7ce11b583a40098`, `dc04292020d744ad95429c2bbf403fe6` | `src/app/capsule/[id]/celebration.tsx` (param `variant`) | overlay |
| 17 | Lưu trữ | `archive.md` | `archive.png`; `archive-empty.png`; `archive-swipe.png` | `1cd65067968b46b198a7b75fa41948f2`; `4f16d736ac3a4639b07841e3c0ff3f94`; `563d87d5497641368cab49cd302b204a` | `src/app/archive/index.tsx` | stack |
| 18 | Chi tiết hộp đã mở | `capsule-detail.md` | `capsule-detail.png` | `4d294b98578448ac81d2837a61adc7ac` | `src/app/archive/[id].tsx` | stack |
| 19 | Hộp thoại "Xóa hộp này?" | `dialog-delete-capsule.md` | `dialog-delete-capsule.png` | `279c2b5c985a4025a47d81ec84a4450f` | `src/app/archive/[id]/delete.tsx` (hoặc dùng chung từ hàng Lưu trữ) | dialog |

Ảnh thiếu hoàn toàn: **không** (35 ảnh cho 19 tệp). Trạng thái "Giảm chuyển động" của các màn hiệu ứng không có ảnh: dựng theo `motion.md` mục 2.

## Lệch đã biết cần bỏ qua khi dựng

Quy tắc chung: theo tệp `.md` và `design-rules.md`/`tokens.md`, không theo chi tiết lệch của ảnh. Lệch **chung nhiều ảnh**: chữ phụ ngả be (Stitch dùng `#d3c5b0`, cần `#B9B6D6`); viền ô nhập be (cần `#6E73A8`); nền một số ảnh gần đen thay vì `#0F1226`; dải tối mỏng ở đầu/đáy ảnh (thanh trạng thái, không phải giao diện); biểu tượng loại sai màu ở vài ảnh (xem mục 2 `tokens.md`).

| Màn hình | Lệch cần bỏ qua (dựng đúng theo cột phải) |
|----------|--------------------------------------------|
| `home` | Đạt. Nút nổi (+) ở trạng thái trống **không** có. Nền Chính mờ ở `locked-capsule-sheet` có biểu tượng lạ (giống nút lọc) ở góc trên phải: bỏ |
| `home-empty` | Biểu tượng hộp lưu trữ cạnh chữ "Lưu trữ" chấp nhận được (là biểu tượng của nút); không nút (+) |
| `launch-error` | Nút "Thử lại" sát đáy, vầng tối quanh hình hộp: đặt nút ở vị trí hợp lý theo tệp `.md`, bỏ vầng tối |
| `onboarding-1..4` | Chữ "mất." mồ côi ở dòng cuối (trang 4): để chữ tự xuống dòng; trang 2 nền gần đen: dùng `#0F1226`; trang 3 tiêu đề hai dòng sát nhau, dải đen ở đáy: tăng khoảng cách, không dải đen |
| `locked-capsule-sheet` | Xem trên. Nền sau chỉ cần `bg.scrim` lên Màn hình Chính thật |
| `select-type` | Đạt |
| `create-capsule` | Bộ đếm "0/200" nằm **trong** ô; đúng là **dưới ô, canh phải** |
| `unlock-time-picker` | Chip được chọn nền xám nâu: dùng `bg.raised` + viền 2 pt `accent` + dấu tích; tấm cao hơn cần, dải tối dưới đáy, tiêu đề căn giữa: tấm vừa nội dung, tiêu đề căn trái theo mô tả |
| `preview-capsule` | Nhãn mục viết hoa toàn bộ ("NỘI DUNG"): viết thường "Nội dung"; ảnh thu nhỏ là gradient: dùng ảnh thật; nền khối nhắc nhở nâu tối: dùng `warning.soft`; văn bản mẫu chỉ là dữ liệu minh họa |
| `dialog-*` | Bóng tối quanh hộp thoại: bỏ (độ nổi bằng viền). `dialog-delete-capsule`: **thừa biểu tượng thùng rác tròn** trên đầu hộp thoại (tùy chọn theo `design-rules.md`, có thể giữ dạng nhỏ) và nền sau chỉ là nền tối: dùng scrim lên màn Lưu trữ thật |
| `notification-primer` | Nền phía sau gần như đen: dùng scrim lên màn hình khóa hộp; hình chuông vẽ lại đúng nét tròn |
| `lock-animation` (đã khóa) | **Lệch phong cách**: nền gần đen, hộp dạng khối vuông: theo `lock-animation-saving.png` (hộp nắp mở, viền ngọc, ổ khóa vàng, tia sáng) và `CapsuleBox` tách lớp |
| `open-capsule` | Nút "Tiếp tục" nằm sát dưới ảnh: **cố định ở đáy** màn hình; ảnh thứ 2 gần như trống: dữ liệu mẫu; nút quay lại tròn: dùng nút "<" của `ScreenHeader` |
| `photo-viewer` | Ảnh phong cảnh vẽ phẳng hơi tối: chỉ là ảnh mẫu |
| `reflection-yesno/-stars` | Nhãn "Câu hỏi bạn đã đặt" màu xanh tím `#8E99DE`: dùng `text.secondary`; vòng sao nền hơi nâu: dùng `bg.surface`; số 4 tô vàng riêng: tô theo `type.decision` đầy sao 1 đến 4 |
| `celebration-cheer` | Đạt (cúp vàng, pháo giấy). Bản đầu `f461e16d...` sai câu chữ: đã thay |
| `celebration-neutral` | Đạt |
| `celebration-encourage` | **Trái tim phải hồng đào `#FF8FA3`** (ảnh vàng); biểu tượng "đôi tay" chỉ là một đường cong: vẽ rõ hơn; "Chạm để bỏ qua" viết HOA: viết thường |
| `celebration-nostalgia` | "Chạm để bỏ qua" viết HOA: viết thường; lộ khung ánh sáng chữ nhật: dùng vầng sáng tròn mờ dần |
| `archive` | Ngày mẫu khác nhau giữa các dòng, chỉ 2 hộp đầu có xem trước, biểu tượng máy ảnh hơi vàng: dữ liệu mẫu, màu Kỷ niệm phải `#C4B5FD`; Quyết định `#7DD3FC` (ảnh xám) |
| `archive-empty` | Biểu tượng bút nhỏ thừa cạnh hình hộp: bỏ |
| `archive-swipe` | **Tên thẻ bị cắt** ("p Mục tiêu") vì thẻ dịch quá xa: dịch đúng bề rộng nút "Xóa" (~88 đến 96 pt), tên và ngày không được cắt; biểu tượng trái tim xanh ngọc, Quyết định hình đầu người, nhãn "Có" màu vàng: sai, theo tokens. Chỉ dùng để tham khảo cử chỉ vuốt |
| `capsule-detail` | **Thanh trên phải là "Chi tiết hộp", không phải "Lưu trữ"** (mô tả chỉ có nút "<" + tiêu đề); bỏ chữ "Thời gian" thừa trong ô ngày; bỏ biểu tượng thừa cạnh nhãn mục; ảnh cao 2070 vì nội dung dài |

## Khối thành phần dùng ở mỗi màn

`home`: ScreenHeader(root), CapsuleCard, FabAdd, Banner (bật thông báo), Toast, EmptyState, Skeleton, ErrorState. `locked-capsule-sheet`: BottomSheet, CapsuleBox/biểu tượng loại, CountdownText(lg), Button. `select-type`: SelectCard x4, Button. `create-capsule`: TextField, hàng thời điểm mở, PhotoThumb, Button, Banner, ConfirmDialog. `unlock-time-picker`: BottomSheet, SelectCard (chip), bộ chọn ngày giờ gốc. `preview-capsule`: ScreenHeader, TypeChip, PhotoThumb, Banner (lỗi), khối nhắc nhở `warning.soft`. `lock-animation`/`open-capsule`/`celebration`: CapsuleBox, SkipHint, hạt. `reflection`: YesNoChoice / StarRating, Banner. `archive`: ArchiveRow, EmptyState, Skeleton, ErrorState. `capsule-detail`: ScreenHeader(back), PhotoThumb, StarRating(readOnly), Button(danger), Skeleton.
