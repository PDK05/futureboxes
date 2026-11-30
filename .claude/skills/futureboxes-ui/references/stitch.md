# Lấy và sinh mockup bằng Google Stitch (MCP)

Nguồn: `design/stitch/README.md` mục "Quy trình công cụ" và "Cách lấy lại mockup", kiểm chứng lại ngày 2026-11-30.

## Mã định danh

| Mục | Giá trị |
|-----|---------|
| Dự án | `projects/1310149186276119722` ("FutureBoxes", riêng tư, `deviceType: MOBILE`, tối, Be Vietnam Pro) |
| Hệ thiết kế | `assets/13400008598551713965` ("FutureBoxes - Đêm sao thư thả") |
| Ảnh đã xuất | `design/stitch/screens/*.png`, rộng 780 (tương ứng 390 pt) |
| ID từng màn hình | `references/screens-map.md` |

Công cụ MCP nạp bằng ToolSearch: `select:mcp__stitch__get_screen,mcp__stitch__download_file,mcp__stitch__get_project,mcp__stitch__list_design_systems,mcp__stitch__generate_screen_from_text`. Khóa API lấy từ biến môi trường `STITCH_API_KEY` (cấu hình ở `.mcp.json`); không in khóa ra hội thoại hay ghi vào tệp.

## 1. Lấy mockup một màn hình đã có

1. Tra ID ở `screens-map.md`.
2. `get_screen` với `name = projects/1310149186276119722/screens/<ID>`. Kết quả có `screenshot.name` và `htmlCode.name`.
3. Ảnh: `download_file` với `name = screenshot.name`. Kết quả là chuỗi base64 rất lớn và công cụ tự lưu ra một tệp `.txt` trong thư mục `tool-results`. **Không đọc/đổ base64 vào hội thoại**: giải mã bằng Bash/Python vào thư mục tạm (scratchpad), rồi mở ảnh bằng công cụ Read:

   ```bash
   python -I -c "import base64,json,sys; d=json.load(open(sys.argv[1])); open(sys.argv[2],'wb').write(base64.b64decode(d['image']))" "<tệp-kết-quả.txt>" "<scratchpad>/<ten>.png"
   ```

   (Điều chỉnh khóa `image` nếu cấu trúc tệp khác; mở tệp bằng cách đọc ~200 ký tự đầu để biết khóa, không in cả tệp.) Ảnh trong `design/stitch/screens/` đã có sẵn: chỉ tải lại khi cần bản mới.
4. Mã HTML (Tailwind + Material Symbols): `download_file` với `name = htmlCode.name` (trường `html`). Kết quả **trả thẳng vào hội thoại và dài**: chỉ tải khi cần tra khoảng cách, lớp, tên biểu tượng; ghi phần cần dùng ra ghi chú rồi bỏ. Mã Stitch chỉ để **tham khảo**, không sao chép vào React Native (token và thành phần của dự án mới là chuẩn).
5. Token hệ thiết kế: `list_design_systems` (`projectId = 1310149186276119722`), xem `references/tokens.md` mục 12 về chỗ lệch.

`list_screens` thường **trả rỗng** dù dự án có màn hình; không dựa vào nó để tìm ID (dùng bảng trong `screens-map.md`).

## 2. Sinh một màn hình mới (khi thiết kế thay đổi)

Chỉ làm khi người dùng yêu cầu thay đổi thiết kế, và cập nhật `design/stitch/README.md` + `screens-map.md` sau đó.

Tham số khuyến nghị:
- `generate_screen_from_text`, `projectId = 1310149186276119722`, `deviceType: MOBILE`, `designSystem: assets/13400008598551713965`, `modelId: GEMINI_3_5_FLASH_LITE` (ra thẳng khung MOBILE rộng 780, nhẹ hơn nên ít hết thời gian).
- Lời nhắn **tiếng Anh, ngắn (3 đến 4 câu)**, đặt câu chữ tiếng Việt trong ngoặc kép, viết "EXACTLY" và "no other text", mở đầu "Create a NEW mobile screen.", dặn "inline SVG, no image files".
- Luôn nhắc: **"no tab bar, no profile button, no settings button, Vietnamese only"**. Nêu màu token cần thiết (nền `#0F1226`, thẻ `#1B1F3B`, nhấn `#FFC857`, chữ phụ `#B9B6D6`).
- Mẫu:

  ```
  Create a NEW mobile screen (390x844), dark theme, use the design system.
  Title EXACTLY "Chưa có hộp nào được mở"; subtitle EXACTLY "Hộp sẽ xuất hiện ở đây sau khi bạn mở."; one yellow primary button EXACTLY "Tạo hộp thời gian".
  No tab bar, no profile button, no settings button, no other text, Vietnamese only. Draw the box illustration as inline SVG, no image files.
  ```

Sau khi sinh: **mở xem ảnh** (Stitch hay tự thêm chip, tiêu đề phụ, logo, bỏ dấu, đổi câu chữ), đối chiếu "Điều cấm" ở `SKILL.md` và màu token; sửa bằng một lời nhắn mới hoặc ghi lệch vào `screens-map.md`. Kết quả đôi khi chỉ trả chữ, không có màn hình: thử lại một lần.

Nếu `generate_screen_from_text` trả khung DESKTOP 2560x2048 (thường xảy ra khi không dùng FLASH_LITE): gọi `edit_screens` với `deviceType: MOBILE` và lời nhắn "Chuyển bố cục sang khung điện thoại dọc chiều rộng 390 (không phải máy tính), giữ nguyên mọi nội dung"; mỗi lần `edit_screens` tạo ID màn hình mới (ghi lại ID mới).

## 3. Xử lý hết thời gian ("quá thời gian") và quá tải

- **Không gọi lại ngay.** Lệnh có thể vẫn chạy ở phía máy chủ; kiểm tra bằng `get_screen` nếu biết ID, hoặc đợi rồi mới thử lại.
- Lời nhắn dài hoặc `edit_screens` hay hết thời gian: rút lời nhắn xuống 3 đến 6 câu, dùng FLASH_LITE.
- Dịch vụ quá tải liên tục: dừng sớm, báo người dùng và dựng theo `design/screens/*.md` + token thay vì chờ Stitch.
- Có thể còn màn hình mồ côi hoặc trùng (DESKTOP, trung gian) trong dự án do các lần hết thời gian; `list_screens` rỗng nên không dọn được; chúng không ảnh hưởng ảnh đã chọn.

## 4. Quy tắc viết cho Stitch (bắt buộc, từ `design-rules.md` mục 8)

1. Chỉ định **MOBILE**, khung 390x844; kiểm tra ảnh xuất rộng 780, nếu ra khung rộng thì sinh lại.
2. Luôn dùng hệ thiết kế của dự án.
3. Câu chữ tiếng Việt đúng nguyên văn tệp màn hình (`copy.md`); nêu rõ không thanh tab đáy, không nút hồ sơ, không nút cài đặt, không chữ tiếng Anh.
4. Sau khi sinh: xem ảnh, đối chiếu "Điều cấm" và màu token.
