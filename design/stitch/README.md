# Thiết kế Stitch cho FutureBoxes (bước 2.3)

Phong cách đã duyệt: **Phong cách 1 "Đêm sao thư thả"** (chủ đề tối, không pha trộn chi tiết của phương án khác). Quy tắc thiết kế: [`../design-rules.md`](../design-rules.md). Đề xuất ban đầu: [`style-proposals.md`](style-proposals.md).

**Tình trạng: đã có ảnh cho cả 19 tệp màn hình** (35 ảnh, đều 780 x 1768, MOBILE). Trong đó phần lớn đạt hoặc lệch nhẹ, và một số ảnh còn lệch nhẹ (xem cột ghi chú ở mục "Bổ sung lượt FLASH_LITE"; nặng nhất là `capsule-detail` thừa tiêu đề "Lưu trữ" và `archive-swipe` bị cắt tên). Khi lập trình hãy theo tệp `.md` và `design-rules.md` cho các chi tiết lệch. Ghi chú hộp thoại bên dưới: các dòng ghi "(chưa có)" ở bảng cũ đã được thay bằng mục bổ sung.

### Kết quả lượt thử lại (2026-11-30)

- Đã **tự mở xem 17 ảnh** (home, home-empty, launch, launch-error, onboarding-1, onboarding-4, locked-capsule-sheet, select-type, create-capsule, preview-capsule, unlock-time-picker, dialog-discard-draft, notification-primer, reflection-stars, lock-animation-saving, cùng các ảnh còn lại do agent con kiểm tra). Mọi ảnh đã xem đều: không thanh tab, không nút hồ sơ/cài đặt, không chữ tiếng Anh, câu chữ đúng nguyên văn, màu đúng token, bố cục đúng tệp `.md`. Các lệch nhỏ đã xác nhận bằng mắt: `home-empty` có hai dải tối (thanh trạng thái) ở đầu và cuối ảnh; `unlock-time-picker` có dải tối dưới đáy và chip được chọn nền xám nâu; `preview-capsule` nhãn mục viết hoa toàn bộ, ảnh là gradient, nền khối nhắc nhở nâu tối; `reflection-stars` nhãn "Câu hỏi bạn đã đặt" màu xanh tím (không phải `#B9B6D6`) và nền vòng sao hơi nâu; `notification-primer` nền phía sau gần như đen. Các lệch này nhỏ, **chưa sửa** vì Stitch không chạy được yêu cầu chỉnh sửa (xem dưới); khi lập trình hãy theo `design-rules.md` và tệp `.md`, không theo các chi tiết lệch này.
- **Không sinh thêm được màn hình nào.** Mọi lời nhắn dài và mọi lệnh `edit_screens` đều "quá thời gian" (đã thử 3 lần cho nhiều màn: celebration chúc mừng, capsule-detail, lock-animation, photo-viewer). Chỉ một lời nhắn rất ngắn sinh được (screen `346fecb51b6c4e10b104de2cce126163`, DESKTOP 2560, chữ "Tuyệt vời! Bạn đã làm được." trên nền tối, không có hệ thiết kế, **không dùng được**), và `edit_screens` sang MOBILE cho nó cũng hết thời gian. Lượt thử lại thứ hai (cùng ngày, lời nhắn 1 đến 2 câu, có và không có hệ thiết kế): celebration chúc mừng (2 lần), hoài niệm (1 lần), capsule-detail (1 lần) đều hết thời gian, nên dừng sớm theo chỉ đạo. Kết luận: dịch vụ Stitch đang quá tải hoặc giới hạn tốc độ; nên thử lại vào thời điểm khác.

## Mã định danh

| Mục | Giá trị |
|-----|---------|
| Dự án Stitch | `1310149186276119722` ("FutureBoxes", riêng tư) |
| Hệ thiết kế | `assets/13400008598551713965` ("FutureBoxes - Đêm sao thư thả"; tối, Be Vietnam Pro, màu nhấn `#FFC857`, nền `#0F1226`; kèm `designMd` rút từ design-rules) |
| Kích thước ảnh | 780 x 1768 (tương ứng 390 x 884 pt, khung di động). Mọi ảnh trong thư mục đã được kiểm tra rộng 780 |

Dự án đề xuất cũ (`214102381274553632`) không dùng lại.

## Bảng màn hình

Ảnh nằm ở `design/stitch/screens/<tên>.png`. "ID" là ID màn hình Stitch cuối cùng (sau mọi lần sửa; mỗi lần `edit_screens` tạo ID mới).

| Tệp `.md` | Ảnh | ID màn hình Stitch | Ghi chú lệch so với mô tả |
|-----------|-----|--------------------|---------------------------|
| `home.md` (có 6 hộp) | `home.png` | `ae55d40caad949a6b94697d1a170f623` | Đạt. Đã sửa "Futureboxes" thành "FutureBoxes" và màu la bàn thành `#7DD3FC`. Thẻ `ready` nổi bật bằng viền vàng, gradient, tia sáng. Nút (+) ở góc dưới phải |
| `home.md` (trống) | `home-empty.png` | `12d4047959ee48e79b776ef16587eb30` | Đạt. Stitch tự thêm biểu tượng hộp lưu trữ nhỏ cạnh chữ "Lưu trữ" (chấp nhận được, là biểu tượng của nút). Không có nút (+) đúng GĐ-H1 |
| `launch.md` (màn hình chờ) | `launch.png` | `f1d680cb4cdf43e79edd64561584df7c` | Đạt |
| `launch.md` (lỗi) | `launch-error.png` | `0530dbae18554bda87353d5dc1fa6e55` | Đạt, nút "Thử lại" nằm sát đáy (khoảng trống lớn so với dòng giải thích); có vầng tối nhẹ quanh hình hộp |
| `onboarding.md` trang 1 | `onboarding-1.png` | `3b14e30f41f2456eb2b4da50fd21db11` | Đạt, khoảng cách mô tả và chấm chỉ báo hơi sát |
| `onboarding.md` trang 2, 3 | (chưa có) | | **Thiếu**, xem bên dưới |
| `onboarding.md` trang 4 | `onboarding-4.png` | `553a17a8ee6243e28e4f887d8611f9e7` | Đạt, chữ "mất." rơi một mình xuống dòng cuối |
| `locked-capsule-sheet.md` | `locked-capsule-sheet.png` | `d76f2b38c86a45abb0f424d5f6e0f1e4` | Đạt. Nền Chính mờ có một biểu tượng rất mờ ở góc trên phải (giống nút lọc, không đọc được). Cần bỏ khi lập trình |
| `locked-capsule-sheet.md` (sẵn sàng) | `locked-capsule-sheet-ready.png` | `33f9ef26635343c5b79aac8d15a144ca` | Đạt |
| `select-type.md` | `select-type.png` | `30562b332f2c4832b1322ac8dff03dd4` | Đạt |
| `select-type.md` (đã chọn) | `select-type-selected.png` | `813f70c6ae414253952529348381cc94` | Đạt |
| `create-capsule.md` | `create-capsule.png` | `40a6d6515fe741edaf34e74e5ef42f58` | Đạt. Bộ đếm "0/200" nằm trong ô nhập bên phải (mô tả: dưới ô) |
| `create-capsule.md` (lỗi) | `create-capsule-error.png` | `422bb429ff5c4e11bef524de7ffb69e7` | Đạt |
| `unlock-time-picker.md` | `unlock-time-picker.png` | `cdfdb3ac33814499b5eaf46a3fd99762` | Đạt, lệch nhẹ: nền chip được chọn chưa rõ tông vàng; tấm cao hơn cần; còn dải tối mỏng dưới đáy; tiêu đề căn giữa |
| `unlock-time-picker.md` (tùy chỉnh) | `unlock-time-picker-custom.png` | `f334a261a5ea48788590f118efae78ad` | Đạt, cùng lệch nhẹ |
| `preview-capsule.md` | `preview-capsule.png` | `cfee117a888f4f08be5ae7fb04159e7d` | Đạt, lệch nhẹ: ảnh thu nhỏ là gradient màu (không phải ảnh); nhãn mục viết hoa toàn bộ ("NỘI DUNG"...) trong khi mô tả viết thường; nền khối nhắc nhở nâu tối thay vì cam nhạt 14%. Văn bản mẫu do Stitch tự viết |
| `dialog-discard-draft.md` | `dialog-discard-draft.png` | `3c22b8ba8132465aabb50972b3c369a2` | Đạt, có bóng tối nhẹ quanh hộp thoại |
| `dialog-confirm-lock.md` | `dialog-confirm-lock.png` | `57bd21c366ec4c4886b9ab5579f388d7` | Đạt |
| `notification-primer.md` | `notification-primer.png` | `2ba02f2ca6b3412e8420cf8f4f28c229` | Đạt, nền phía sau gần như đen (không nhận ra màn hình khóa hộp). Hình chuông đã vẽ lại bằng SVG sau lần đầu bị vỡ |
| `lock-animation.md` (đang lưu) | `lock-animation-saving.png` | `4d36cfa7f8764550812325da08223ae9` | Đạt. Hộp nắp mở, viền ngọc, ổ khóa vàng, tia sáng, vòng quay + "Đang lưu hộp..." |
| `lock-animation.md` (đã khóa) | (chưa có) | `5011e8e89b944502918a414512a9c939` (đang ở khung DESKTOP 2560 x 2048) | **Thiếu ảnh**: chuyển sang MOBILE bị quá thời gian nhiều lần |
| `reflection.md` (Có/Không) | `reflection-yesno.png` | `004af96406694021bab01f5c2b34c0d6` | Đạt, nhãn "Câu hỏi bạn đã đặt" lệch màu (`#8E99DE` thay `#B9B6D6`) |
| `reflection.md` (thang sao) | `reflection-stars.png` | `42286abe77f14f31ba3f155762f6b5e3` | Đạt, nền vòng sao hơi nâu; số 4 tô vàng riêng |

### Bổ sung lượt FLASH_LITE (2026-11-30)

Sinh bằng `modelId: GEMINI_3_5_FLASH_LITE` (xem "Quy trình công cụ"). Cột "Kiểm tra" là kết quả tự mở xem ảnh (các ảnh có dấu * do tôi tự xem; còn lại theo báo cáo agent con đã mở xem).

| Tệp `.md` | Ảnh | ID màn hình Stitch | Kiểm tra |
|-----------|-----|--------------------|----------|
| `celebration.md` Chúc mừng | `celebration-cheer.png` | `d0939319763d45dea6ae7e340a70bc86` | Đạt*. Cúp vàng, pháo giấy, "Tuyệt vời! Bạn đã làm được.", "Chạm để bỏ qua". (Bản đầu `f461e16d...` sai câu chữ nên đã thay) |
| `celebration.md` Hoài niệm | `celebration-nostalgia.png` | `dc04292020d744ad95429c2bbf403fe6` | Đạt. "Chạm để bỏ qua" bị viết HOA; hơi lộ khung ánh sáng chữ nhật |
| `celebration.md` Động viên | `celebration-encourage.png` | `c59ef7ae681a45eea7ce11b583a40098` | Chấp nhận. Câu chữ đúng; trái tim màu vàng (cần hồng đào), đôi tay chỉ là một đường cong; "Chạm để bỏ qua" viết HOA |
| `celebration.md` Trung tính | `celebration-neutral.png` | `fadb1332ed6a496d8406d4292755f26e` | Đạt |
| `open-capsule.md` (nội dung) | `open-capsule.png` | `635d9a773ab447f7bfe114b985d32acb` | Đạt phần lớn (sinh lại): hết chip thừa, 3 ảnh phong cảnh không chữ. Lệch nhẹ: nút "Tiếp tục" nằm ngay dưới ảnh (cần cố định ở đáy khi lập trình), ảnh thứ 2 gần như trống, nút quay lại là mũi tên tròn |
| `open-capsule.md` (hoạt ảnh) | `open-capsule-animation.png` | `3c8f6aab17a94762b9b4738fcde7b051` | Đạt (sinh lại): hộp nắp mở, ánh vàng, hạt sao, chỉ có "Chạm để bỏ qua"; hết logo lạ |
| `photo-viewer.md` | `photo-viewer.png` | `51c29607b5ce41a29257603262dd8e1b` | Đạt (ảnh phong cảnh vẽ phẳng, hơi tối) |
| `lock-animation.md` (đã khóa) | `lock-animation.png` | `cfdfd108387c48cba3fbba972defad41` | Nội dung đạt; **lệch phong cách**: nền gần đen, hộp dạng khối vuông kiểu biểu tượng, khác `lock-animation-saving.png` |
| `onboarding.md` trang 2 | `onboarding-2.png` | `8717d5f213a04f8a9c3cac368f2eced0` | Đạt; nền gần đen thay vì `#0F1226` |
| `onboarding.md` trang 3 | `onboarding-3.png` | `f40d1392bbea48cc94a7870b666c255a` | Chấp nhận; tiêu đề hai dòng sát nhau, dải đen ở đáy |
| `archive.md` (danh sách) | `archive.png` | `1cd65067968b46b198a7b75fa41948f2` | Đạt (sinh lại): hết tiêu đề phụ và huy hiệu; nhãn Có/Không/4/5/không nhãn đúng. Lệch nhẹ: ngày mẫu khác nhau giữa các dòng (chỉ là dữ liệu mẫu), chỉ 2 hộp đầu có xem trước, biểu tượng máy ảnh hơi vàng |
| `archive.md` (trống) | `archive-empty.png` | `4f16d736ac3a4639b07841e3c0ff3f94` | Đạt; có biểu tượng bút nhỏ thừa cạnh hình hộp |
| `archive.md` (vuốt xóa) | `archive-swipe.png` | `563d87d5497641368cab49cd302b204a` | Đạt phần lớn: nút "Xóa" thùng rác hồng nhạt/`#FF8A80` rõ. Lệch: thẻ đầu dịch quá xa nên tên và ngày bị cắt ("p Mục tiêu"), biểu tượng trái tim xanh ngọc, biểu tượng Quyết định là hình đầu người, nhãn "Có" màu vàng. Chỉ dùng để tham khảo cử chỉ vuốt |
| `capsule-detail.md` | `capsule-detail.png` | `4d294b98578448ac81d2837a61adc7ac` | Khá (sinh lại; ảnh cao 2070): ô ảnh là 3 hình phong cảnh không chữ; đủ "Nội dung", "Ảnh", "Tự đánh giá", "Câu trả lời: Có", "Xóa hộp". Lệch: thanh trên có tiêu đề "Lưu trữ" (sai, mô tả chỉ có nút "<"), thừa chữ "Thời gian" trong ô ngày, thêm biểu tượng cạnh nhãn mục |
| `dialog-delete-capsule.md` | `dialog-delete-capsule.png` | `279c2b5c985a4025a47d81ec84a4450f` | Đạt; thừa biểu tượng thùng rác tròn trên đầu hộp thoại; nền sau chỉ là nền tối (không thấy danh sách mờ) |

### Việc còn lại

- Sinh lại nếu muốn bản sạch hơn: `capsule-detail` (bỏ tiêu đề "Lưu trữ", chữ "Thời gian"), `archive-swipe` (thẻ đầu bị cắt tên).
- Chỉnh nhỏ nếu còn thời gian: màu trái tim của `celebration-encourage`, `lock-animation` (đồng bộ với `lock-animation-saving`), các lệch nhẹ ở mục trước.

Có thể còn một số màn hình mồ côi hoặc trùng (DESKTOP, trung gian) trong dự án Stitch do các lần quá thời gian; công cụ `list_screens` luôn trả rỗng nên không dọn được. Chúng không ảnh hưởng ảnh đã chọn ở bảng trên.

## Quy trình công cụ (rút từ thực tế)

0. **Khi Stitch quá tải (hết thời gian liên tục), dùng `modelId: GEMINI_3_5_FLASH_LITE`** cùng `deviceType: MOBILE` và `designSystem: assets/13400008598551713965`, lời nhắn tiếng Anh NGẮN (3 đến 4 câu) kèm câu chữ tiếng Việt trong ngoặc kép, viết "EXACTLY" và "no other sentence/text", mở đầu "Create a NEW mobile screen.", dặn "inline SVG, no image files". Cách này ra thẳng MOBILE width 780 (không cần `edit_screens`). Stitch vẫn hay tự thêm thành phần (chip, tiêu đề phụ, logo), tự đổi câu chữ hoặc bỏ dấu, nên PHẢI mở xem từng ảnh. Đôi khi kết quả chỉ trả chữ, không có màn hình: thử lại.

1. `generate_screen_from_text` hầu như luôn trả khung DESKTOP 2560 x 2048 dù truyền `deviceType: MOBILE` (trừ vài lần đầu). Cách chữa: ngay sau đó gọi `edit_screens` với `deviceType: MOBILE`, lời nhắn "Chuyển bố cục sang khung điện thoại dọc chiều rộng 390 (KHÔNG phải máy tính), giữ nguyên mọi nội dung". Kết quả là màn hình MOBILE mới (ID mới), rộng 780.
2. Lời nhắn ngắn (3 đến 6 câu) ít quá thời gian hơn lời nhắn dài. Hình minh họa dặn rõ "vẽ SVG nội tuyến, không dùng thẻ img" để tránh ảnh vỡ.
3. `list_screens` trả rỗng; lấy ID từ kết quả sinh. Khi quá thời gian không có ID để kiểm tra.
4. `download_file` ảnh trả base64 rất lớn và tự lưu thành tệp `.txt` trong thư mục `tool-results`; giải mã bằng một đoạn Python nhỏ rồi ghi thành `.png`.
5. Tải HTML qua `download_file` trả thẳng vào hội thoại (dài) nên **chưa lưu** vào `design/stitch/html/`. Có thể tải lại khi lập trình.

## Cách lấy lại mockup qua Stitch MCP

1. Nạp công cụ: ToolSearch `select:mcp__stitch__get_screen,mcp__stitch__download_file`.
2. Lấy thông tin: `get_screen` với `name = projects/1310149186276119722/screens/<ID ở bảng>`; kết quả có `screenshot.name` và `htmlCode.name`.
3. Ảnh: `download_file` với `name = screenshot.name` (kết quả lớn, tự lưu ra tệp `.txt`; giải mã base64 trường `image`).
4. Mã HTML (Tailwind, biểu tượng Material Symbols): `download_file` với `name = htmlCode.name`, trường `html`. Dùng để tham khảo lớp, khoảng cách, tên biểu tượng.
5. Token màu/phông: `list_design_systems` với `projectId` rồi đọc hệ `assets/13400008598551713965`.

Bước 2.4 (skill `futureboxes-ui`) nên đọc `get_screen` cho từng màn cần tham chiếu.

## Câu chữ mới (đã duyệt 2026-11-30)

Các câu sau chưa có trong PRD (đề xuất ở `design/screens/`), nay đã xuất hiện trong thiết kế và cần duyệt cùng thiết kế:

| Nơi dùng | Câu chữ |
|----------|---------|
| Màn hình Chính (trống) | "Viết một lời nhắn cho chính bạn trong tương lai."; nút "Tạo hộp" |
| Lỗi khởi động | "Không thể tải dữ liệu" (có trong luồng F1); "Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại."; "Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục."; "Đang chuẩn bị dữ liệu..." |
| Giới thiệu (4 trang) | Trang 1 "Hộp thời gian là gì?" + mô tả; trang 2 "Bốn loại hộp thời gian" + mô tả; trang 3 "Khóa, đếm ngược và nhận thông báo" + mô tả; trang 4 "Dữ liệu chỉ lưu trên máy" + mô tả (đủ nguyên văn ở `onboarding.md`); nút "Bỏ qua", "Tiếp", "Bắt đầu". Hiện đã có thiết kế trang 1 và 4 |
| Giải thích quyền thông báo | "Bật thông báo để không bỏ lỡ hộp của bạn"; "Khi đến giờ mở, FutureBoxes sẽ báo cho bạn ngay cả khi ứng dụng đang đóng." |
| Tạo hộp | Gợi ý câu hỏi: Cảm xúc "Bạn có cảm thấy tốt hơn không?", Quyết định "Quyết định này đúng đến mức nào?"; "Có ảnh không còn tồn tại, hãy bỏ ảnh đó"; "Cần quyền truy cập ảnh để thêm ảnh"; "Hãy viết gì đó cho tương lai" và các câu lỗi kiểm tra trong `create-capsule.md` |
| Chọn thời điểm mở | "Tùy chỉnh ngày giờ"; dòng tóm tắt "(mở sau X ngày)" |
| Chọn loại hộp | Các dòng mô tả từng loại (có trong luồng F3/PRD, cần xác nhận lần cuối) |
| Hộp thoại "Bỏ hộp đang soạn?" | "Nội dung bạn đã nhập sẽ bị mất." |
| Khóa hộp | "Hộp đã được khóa"; "Mở vào [ngày giờ]"; "Đang lưu hộp..."; các biểu ngữ lỗi lưu |
| Tự đánh giá | Nhãn "Câu hỏi bạn đã đặt"; "Thấp nhất" / "Cao nhất"; câu mặc định "Kết quả có như bạn mong đợi không?" |
| Tấm hộp đang khóa | "Chưa đến giờ mở"; "Hộp đã sẵn sàng để mở" + nút "Mở hộp" |
| Lưu trữ (chưa có ảnh) | "Hộp sẽ xuất hiện ở đây sau khi bạn mở."; "Không tải được Lưu trữ" |
| Xóa hộp (chưa có ảnh) | "Ảnh của hộp cũng sẽ bị xóa khỏi máy."; thông báo ngắn "Đã xóa hộp"; "Không xóa được, hãy thử lại" |
| Hiệu ứng (chưa có ảnh) | "Tuyệt vời! Bạn đã làm được."; "Mọi trải nghiệm đều đáng giá."; "Không sao cả, bạn đã dũng cảm nhìn lại."; "Một kỷ niệm từ [ngày tạo]."; "Chạm để bỏ qua" |
| Khác | "Hộp này không còn tồn tại"; "Không mở được hộp"; "Không lưu được, hãy thử lại" |

Câu chữ do Stitch tự thêm (văn bản mẫu nội dung hộp ở Xem trước...) chỉ là dữ liệu minh họa, không phải câu chữ giao diện.
