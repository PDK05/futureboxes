# Mô tả màn hình (bước Thiết kế 2.2)

Thư mục này mô tả từng màn hình và lớp phủ của FutureBoxes: mục đích, bố cục, thành phần, tương tác, hoạt ảnh, điều hướng, trạng thái, khả năng tiếp cận và ghi chú cho bước Stitch (2.3). **Chưa chọn phong cách hay màu sắc cụ thể**, chỉ mô tả cấu trúc, nội dung và hành vi. Nguồn: `PRD.md` (phiên bản 1.1) và `design/flows/` (12 luồng đã duyệt).

## Mục lục

1. [Thuật ngữ](#thuật-ngữ)
2. [Danh sách màn hình](#danh-sách-màn-hình)
3. [Màn hình → tính năng → luồng](#màn-hình--tính-năng--luồng)
4. [Sơ đồ điều hướng](#sơ-đồ-điều-hướng)
5. [Quy ước chung cho mọi màn hình](#quy-ước-chung-cho-mọi-màn-hình)
6. [Thành phần dùng chung](#thành-phần-dùng-chung)
7. [Nội dung thông báo của hệ điều hành](#nội-dung-thông-báo-của-hệ-điều-hành)
8. [Đối chiếu tiêu chí nghiệm thu (AC)](#đối-chiếu-tiêu-chí-nghiệm-thu-ac)
9. [Quyết định đã chốt và giả định](#quyết-định-đã-chốt-và-giả-định)

## Thuật ngữ

| Thuật ngữ | Giải thích | Ví dụ trong FutureBoxes |
|-----------|-----------|--------------------------|
| Màn hình | Một trang đầy đủ người dùng nhìn và thao tác. | Màn hình Chính, màn hình Lưu trữ. |
| Lớp phủ | Thành phần hiện chồng lên màn hình đang có, màn hình phía sau vẫn còn. | Hộp thoại xác nhận, tấm trượt đáy. |
| Khung dây (wireframe) | Hình vẽ đơn giản (bằng ký tự hoặc nét) cho thấy vị trí các thành phần, không có màu và kiểu chữ. | Hình ASCII trong mục "Bố cục" của mỗi tệp. |
| Thành phần | Một khối giao diện có chức năng riêng. | Nút "Tiếp tục", thẻ hộp, ô nhập nội dung. |
| Hộp thoại | Khung nhỏ nổi giữa màn hình, chặn thao tác phía sau cho đến khi người dùng chọn. | "Xóa hộp này? Thao tác không thể hoàn tác." |
| Tấm trượt đáy (bottom sheet) | Bảng trượt từ đáy lên phủ một phần màn hình, vuốt xuống để đóng. | Tấm "Hộp này sẽ mở vào ..." khi chạm hộp đang khóa. |
| Thông báo ngắn (toast) | Dòng chữ nhỏ nổi ở đáy, tự biến mất sau vài giây, không chặn thao tác. | "Hộp này không còn tồn tại". |
| Biểu ngữ (banner) | Dải thông tin ở đầu màn hình, nằm lại cho đến khi người dùng đóng. | "Bật thông báo để biết khi hộp sẵn sàng". |
| Nút nổi (FAB) | Nút tròn lơ lửng ở góc dưới, luôn thấy khi cuộn. | Nút (+) tạo hộp ở màn hình Chính. |
| Thẻ hộp | Ô vuông đại diện một hộp trên lưới Màn hình Chính. | Thẻ có biểu tượng Mục tiêu và "5:30:45". |
| Khung chờ (skeleton) | Ô xám mờ giữ chỗ trong lúc dữ liệu đang tải. | 6 ô thay cho 6 thẻ khi mở màn hình Chính. |
| Trạng thái trống | Giao diện khi chưa có dữ liệu. | "Chưa có hộp nào được mở". |
| Trạng thái lỗi | Giao diện khi thao tác thất bại, kèm cách xử lý. | "Không tải được Lưu trữ" + nút "Thử lại". |
| Vùng chạm | Diện tích ngón tay có thể chạm để kích hoạt một thành phần. | Mỗi nút phải rộng cao tối thiểu 44 x 44 pt. |
| Vùng chạm mở rộng | Vùng chạm lớn hơn hình vẽ nhìn thấy. | Dấu x trên ảnh nhỏ 20 pt nhưng chạm được trong 44 pt. |
| pt (điểm) | Đơn vị kích thước độc lập với độ phân giải màn hình. | Màn hình điện thoại phổ biến rộng khoảng 360–430 pt. |
| Vùng an toàn | Phần màn hình không bị tai thỏ, thanh trạng thái, thanh điều hướng che. | Nút "Tiếp tục" ở đáy nằm trên thanh điều hướng của Android. |
| Cỡ chữ động | Chữ phóng to/thu nhỏ theo cài đặt cỡ chữ của điện thoại. | Người dùng đặt chữ 200% thì mọi chữ phóng gấp đôi. |
| Tương phản | Tỉ lệ độ sáng giữa chữ và nền; chuẩn WCAG 2.1 AA yêu cầu 4,5:1 cho chữ thường, 3:1 cho chữ lớn và thành phần giao diện. | Chữ xám nhạt trên nền trắng có thể không đạt 4,5:1. |
| Trình đọc màn hình | Chức năng đọc thành tiếng giao diện cho người khiếm thị (VoiceOver trên iOS, TalkBack trên Android). | Đọc "Hộp Mục tiêu, sẵn sàng mở. Chạm để mở." |
| Nhãn trợ năng | Chữ chỉ dành cho trình đọc màn hình, mô tả thành phần. | Dấu x trên ảnh có nhãn "Bỏ ảnh 1". |
| Giảm chuyển động | Cài đặt trợ năng của điện thoại để hạn chế hoạt ảnh lớn. | Bật thì pháo giấy được thay bằng biểu tượng tĩnh. |
| Hoạt ảnh | Chuyển động trên giao diện. | Nắp hộp bật mở trong 1–2 giây. |
| Hiệu ứng lò xo | Chuyển động có độ nảy nhẹ như lò xo. | Thẻ được chọn phóng nhẹ rồi về kích thước cũ. |
| Mờ chéo | Hai nội dung chồng lên nhau, một cái mờ đi, một cái hiện lên. | Chữ "5:30:45" đổi thành "Sẵn sàng mở". |
| Phản hồi rung (haptic) | Rung ngắn của điện thoại để xác nhận thao tác. | Một nhịp rung chắc khi ổ khóa khép. |
| Ngăn xếp điều hướng | Các màn hình xếp chồng; nút quay lại bỏ màn hình trên cùng. | Chính → Lưu trữ → Chi tiết. |
| Liên kết sâu (deep link) | Mở ứng dụng thẳng tới một màn hình cụ thể. | Chạm thông báo thì vào thẳng màn hình Mở hộp của hộp đó. |
| Chỉ xem (read-only) | Hiển thị được nhưng không sửa được. | Câu trả lời tự đánh giá trong Chi tiết. |
| Thị sai (parallax) | Các lớp hình chuyển động với tốc độ khác nhau tạo cảm giác chiều sâu. | Hình minh họa trượt chậm hơn chữ ở phần giới thiệu. |

## Danh sách màn hình

Gồm 13 màn hình (kể cả màn hình hiệu ứng và trình xem ảnh) và 6 lớp phủ, tổng 19 tệp.

| Tệp | Tên | Loại |
|-----|-----|------|
| [launch.md](launch.md) | Màn hình chờ và lỗi khởi động | Màn hình |
| [onboarding.md](onboarding.md) | Giới thiệu ban đầu (4 trang) | Màn hình |
| [home.md](home.md) | Màn hình Chính | Màn hình gốc |
| [locked-capsule-sheet.md](locked-capsule-sheet.md) | Tấm thông tin hộp đang khóa | Lớp phủ (tấm trượt đáy) |
| [select-type.md](select-type.md) | Chọn loại hộp | Màn hình |
| [create-capsule.md](create-capsule.md) | Tạo hộp (biểu mẫu) | Màn hình |
| [unlock-time-picker.md](unlock-time-picker.md) | Chọn thời điểm mở | Lớp phủ (tấm trượt đáy) |
| [preview-capsule.md](preview-capsule.md) | Xem trước hộp | Màn hình |
| [dialog-discard-draft.md](dialog-discard-draft.md) | Hộp thoại "Bỏ hộp đang soạn?" | Lớp phủ (hộp thoại) |
| [dialog-confirm-lock.md](dialog-confirm-lock.md) | Hộp thoại "Khóa hộp này?" | Lớp phủ (hộp thoại) |
| [notification-primer.md](notification-primer.md) | Giải thích trước khi xin quyền thông báo | Lớp phủ (tấm trượt đáy) |
| [lock-animation.md](lock-animation.md) | Khóa hộp: đang lưu và hoạt ảnh đóng hộp | Màn hình |
| [open-capsule.md](open-capsule.md) | Mở hộp: hoạt ảnh mở và nội dung | Màn hình |
| [photo-viewer.md](photo-viewer.md) | Xem ảnh toàn màn hình | Màn hình (phủ) |
| [reflection.md](reflection.md) | Tự đánh giá | Màn hình |
| [celebration.md](celebration.md) | Hiệu ứng chúc mừng, động viên, trung tính, hoài niệm | Màn hình |
| [archive.md](archive.md) | Lưu trữ (danh sách hộp đã mở) | Màn hình |
| [capsule-detail.md](capsule-detail.md) | Chi tiết hộp đã mở | Màn hình |
| [dialog-delete-capsule.md](dialog-delete-capsule.md) | Hộp thoại "Xóa hộp này?" | Lớp phủ (hộp thoại) |

Các thông báo ngắn (toast) và biểu ngữ không có tệp riêng: là thành phần dùng chung (xem mục 6), nội dung chi tiết ở màn hình sử dụng chúng.

## Màn hình → tính năng → luồng

| Màn hình | Tính năng / AC chính | Luồng |
|----------|----------------------|-------|
| `launch.md` | F1 (AC 1.1, 1.3, 1.4), F6 (đồng bộ), F7 AC 7.5, F13 AC 13.1/13.4 | F1-app-launch |
| `onboarding.md` | F13 (AC 13.1–13.4) | F13-onboarding |
| `home.md` | F2 (AC 2.1–2.8), F6 (AC 6.1–6.4), F5 (AC 5.1–5.3), F14 (AC 14.1, 14.3, 14.4) | F2-home, F6-capsule-timer |
| `locked-capsule-sheet.md` | F2 AC 2.6, F5 AC 5.1–5.3, F6, F8 AC 8.1 | F2-home, F6, F7, F8 |
| `select-type.md` | F3 (AC 3.1–3.5) | F3-select-type |
| `create-capsule.md` | F4 (AC 4.1–4.6, 4.9) | F4-create-capsule |
| `unlock-time-picker.md` | F4 (AC 4.5, 4.6) | F4-create-capsule |
| `preview-capsule.md` | F4 (AC 4.7, 4.8) | F4-create-capsule, F5 |
| `dialog-discard-draft.md` | F4 AC 4.9 | F4-create-capsule |
| `dialog-confirm-lock.md` | F4 AC 4.8, F5 | F5-lock-capsule |
| `notification-primer.md` | F7 AC 7.1 | F5-lock-capsule |
| `lock-animation.md` | F5 (AC 5.4–5.6), F7 (AC 7.1, 7.2), F1 (AC 1.1, 1.2) | F5-lock-capsule |
| `open-capsule.md` | F8 (AC 8.1–8.6), F7 AC 7.5 | F8-open-capsule, F7 |
| `photo-viewer.md` | F8 AC 8.4, F11 AC 11.4 | F8, F11 |
| `reflection.md` | F9 (AC 9.1–9.6), F10 AC 10.7 | F9-reflection-celebration |
| `celebration.md` | F10 (AC 10.1–10.7), F9 AC 9.6 | F9-reflection-celebration |
| `archive.md` | F11 (AC 11.1–11.3, 11.6), F12 (AC 12.4, 12.5), F14 (AC 14.2–14.4) | F11-archive, F12 |
| `capsule-detail.md` | F11 (AC 11.4, 11.5, 11.7), F10 AC 10.7 (đích đến) | F11-archive, F9, F7 |
| `dialog-delete-capsule.md` | F12 (AC 12.1–12.3) | F12-delete-capsule |

### Mọi tính năng có giao diện đều có màn hình

| Tính năng | Có giao diện? | Màn hình |
|-----------|---------------|----------|
| F1 Lưu trữ dữ liệu | Chỉ ở lỗi khởi động | `launch.md` |
| F2 Màn hình Chính | Có | `home.md`, `locked-capsule-sheet.md` |
| F3 Chọn loại hộp | Có | `select-type.md` |
| F4 Tạo hộp | Có | `create-capsule.md`, `unlock-time-picker.md`, `preview-capsule.md`, `dialog-discard-draft.md`, `dialog-confirm-lock.md` |
| F5 Khóa hộp | Có | `dialog-confirm-lock.md`, `lock-animation.md` |
| F6 Đếm ngược | Có | `home.md`, `locked-capsule-sheet.md` |
| F7 Thông báo | Một phần | `notification-primer.md` (xin quyền), thông báo hệ điều hành (mục 7), `home.md` (biểu ngữ) |
| F8 Mở hộp | Có | `open-capsule.md`, `photo-viewer.md` |
| F9 Tự đánh giá | Có | `reflection.md` |
| F10 Hiệu ứng chúc mừng | Có | `celebration.md` |
| F11 Lưu trữ | Có | `archive.md`, `capsule-detail.md` |
| F12 Xóa hộp | Có | `dialog-delete-capsule.md`, `archive.md`, `capsule-detail.md` |
| F13 Giới thiệu ban đầu | Có | `onboarding.md` |
| F14 Trạng thái trống | Có | `home.md`, `archive.md` |

## Sơ đồ điều hướng

```mermaid
flowchart TD
    LAUNCH["Màn hình chờ và lỗi khởi động"]
    ONB["Giới thiệu ban đầu"]
    HOME["Màn hình Chính"]
    SHEET["Tấm hộp đang khóa"]
    TYPE["Chọn loại hộp"]
    CREATE["Tạo hộp"]
    PICK["Chọn thời điểm mở"]
    DDISC["Hộp thoại Bỏ hộp đang soạn"]
    PREVIEW["Xem trước"]
    DLOCK["Hộp thoại Khóa hộp này"]
    LOCKANI["Khóa hộp: lưu và hoạt ảnh đóng"]
    PRIMER["Giải thích xin quyền thông báo"]
    OPEN["Mở hộp"]
    VIEWER["Xem ảnh toàn màn hình"]
    REFL["Tự đánh giá"]
    CELEB["Hiệu ứng"]
    ARCH["Lưu trữ"]
    DET["Chi tiết hộp đã mở"]
    DDEL["Hộp thoại Xóa hộp này"]

    LAUNCH -->|"Lần đầu mở"| ONB
    LAUNCH -->|"Đã xem giới thiệu"| HOME
    LAUNCH -->|"Chạm thông báo, hộp ready"| OPEN
    LAUNCH -->|"Chạm thông báo, hộp opened"| DET
    ONB -->|"Bắt đầu hoặc Bỏ qua"| HOME

    HOME -->|"Chạm thẻ locked"| SHEET
    SHEET -->|"Đóng"| HOME
    SHEET -->|"Mở hộp, khi vừa đến giờ"| OPEN
    HOME -->|"Chạm thẻ ready"| OPEN
    HOME -->|"Nút nổi hoặc Tạo hộp"| TYPE
    HOME -->|"Lưu trữ"| ARCH

    TYPE -->|"Tiếp tục"| CREATE
    TYPE -->|"Đóng"| HOME
    CREATE -->|"Đổi loại"| TYPE
    CREATE -->|"Hàng thời điểm mở"| PICK
    PICK -->|"Xong hoặc Hủy"| CREATE
    CREATE -->|"Quay lại khi đã nhập"| DDISC
    DDISC -->|"Ở lại"| CREATE
    DDISC -->|"Bỏ"| HOME
    CREATE -->|"Xem trước hợp lệ"| PREVIEW
    PREVIEW -->|"Sửa"| CREATE
    PREVIEW -->|"Khóa hộp"| DLOCK
    DLOCK -->|"Hủy"| PREVIEW
    DLOCK -->|"Khóa"| LOCKANI
    LOCKANI -->|"Quyền chưa hỏi"| PRIMER
    PRIMER -->|"Tiếp tục"| LOCKANI
    LOCKANI -->|"Thành công"| HOME
    LOCKANI -->|"Lỗi lưu"| PREVIEW

    OPEN -->|"Tiếp tục: Cảm xúc, Mục tiêu, Quyết định"| REFL
    OPEN -->|"Tiếp tục: Kỷ niệm"| CELEB
    OPEN -->|"Quay lại"| HOME
    REFL -->|"Hoàn tất"| CELEB
    REFL -->|"Quay lại"| OPEN
    CELEB -->|"Hết hiệu ứng hoặc chạm"| DET

    ARCH -->|"Chạm một dòng"| DET
    ARCH -->|"Vuốt để xóa"| DDEL
    ARCH -->|"Trạng thái trống: Tạo hộp"| TYPE
    ARCH -->|"Quay lại"| HOME
    DET -->|"Quay lại"| ARCH
    DET -->|"Xóa hộp"| DDEL
    DDEL -->|"Xóa xong"| ARCH

    OPEN -.->|"Chạm ảnh"| VIEWER
    DET -.->|"Chạm ảnh"| VIEWER
    PREVIEW -.->|"Chạm ảnh"| VIEWER
    CREATE -.->|"Chạm ảnh"| VIEWER
```

Ghi chú về ngăn xếp điều hướng:
- Màn hình Chính luôn ở đáy. Tạo hộp: Chính → Chọn loại → Tạo hộp → Xem trước; sau khi khóa, cả ngăn xếp tạo hộp được thay bằng Màn hình Chính.
- Mở hộp: Chính → Mở hộp → Tự đánh giá. Sau khi ghi nhận và hiệu ứng, ngăn xếp được thay bằng Chính → Lưu trữ → Chi tiết (quyết định đã chốt GĐ11.3); từ Chi tiết quay lại về Lưu trữ, rồi về Chính.
- Chạm thông báo: hộp `ready` → Chính → Mở hộp; hộp `opened` → Chính → Lưu trữ → Chi tiết; hộp `locked` → Chính + tấm "Chưa đến giờ mở"; hộp không tồn tại → Chính + thông báo ngắn "Hộp này không còn tồn tại".

## Quy ước chung cho mọi màn hình

Các quy ước dưới đây áp dụng cho cả 19 tệp; tệp từng màn hình chỉ nêu thêm phần riêng.

**Nền tảng và khung hình**
- Điện thoại, hướng dọc (khóa hướng dọc ở v1). Khung hình tham chiếu cho Stitch: 390 x 844 pt (iPhone 14/15); kiểm tra thêm 360 x 800 pt (Android phổ biến) và màn hình nhỏ 320 x 568 pt.
- Tôn trọng vùng an toàn trên, dưới và hai bên. Thành phần cố định ở đáy phải nằm trên thanh điều hướng/cử chỉ hệ thống.
- Phím quay lại và cử chỉ quay lại của hệ điều hành luôn có cùng hành vi với nút quay lại trên màn hình, trừ khi tệp màn hình nêu khác.

**Ngôn ngữ và định dạng**
- Chỉ tiếng Việt (PRD C6). Câu chữ in nguyên văn trong dấu ngoặc kép là câu chữ chính thức; câu chữ ghi "đề xuất" có thể chỉnh sau.
- Ngày: "29/11/2026". Giờ: 24 giờ, "08:00". Ngày giờ ghép: "08:00 ngày 01/12/2026". Theo múi giờ của thiết bị.
- Đếm ngược (F6): từ 1 ngày trở lên "3 ngày 5 giờ 30 phút"; dưới 1 ngày "5:30:45"; đến giờ: "Sẵn sàng mở". Chuỗi dài nhất: "3650 ngày 0 giờ 0 phút".

**Khả năng tiếp cận (tối thiểu WCAG 2.1 AA)**
- Vùng chạm tối thiểu 44 x 44 pt (nút chính 48 pt trở lên); khoảng cách giữa hai vùng chạm kề nhau tối thiểu 8 pt.
- Tương phản chữ thường tối thiểu 4,5:1; chữ lớn và thành phần giao diện (viền ô nhập, biểu tượng) tối thiểu 3:1. Không dùng màu làm kênh thông tin duy nhất (4 loại hộp có cả hình biểu tượng và tên loại).
- Mọi thành phần tương tác có nhãn trợ năng, vai trò (nút, nhóm chọn, tiêu đề) và trạng thái (đã chọn, không khả dụng).
- Cỡ chữ động: không khóa cỡ chữ; bố cục co giãn, cuộn được; chỗ chật (thẻ hộp, nút) giới hạn phóng ở 130% và nêu rõ trong tệp.
- Giảm chuyển động: mọi hoạt ảnh lớn (khóa, mở, hiệu ứng, trượt trang) có phương án tĩnh hoặc mờ dần ngắn.
- Không nhấp nháy quá 3 lần mỗi giây.
- Thứ tự tiêu điểm của trình đọc màn hình theo thứ tự đọc tự nhiên (trên xuống dưới, trái sang phải); mọi cử chỉ (vuốt, chụm, kéo) có cách thay thế.

**Chuyển động (thang thời lượng dùng chung)**
- Phản hồi nhấn: 100 ms. Đổi trạng thái nhỏ: 150 ms. Hộp thoại, tấm, chuyển trang: 200–300 ms. Hoạt ảnh khóa/mở: 1–2 giây. Hiệu ứng chúc mừng: 2–3 giây.
- Chỉ làm động `transform` và `opacity` trên luồng giao diện (Reanimated) để giữ 60 FPS; tránh làm động kích thước/bố cục của danh sách dài và tránh bóng đổ, làm mờ nền nặng.
- Đường cong: vào dùng giảm tốc, ra dùng tăng tốc, nhấn mạnh dùng lò xo nhẹ.

**Phản hồi rung (haptic)**
- Chỉ dùng ở các điểm có ý nghĩa: chọn (nhẹ), xác nhận quan trọng (vừa), khóa hộp (chắc), kết quả (nhịp thành công). Không rung khi cuộn hay gõ chữ. Có thể tắt theo cài đặt hệ điều hành. Xác nhận API ở giai đoạn lập trình (qua Context7).

**Thông tin bảo mật hiển thị**
- Màn hình Chính, thông báo ngắn và nhãn trợ năng của hộp `locked` không bao giờ chứa văn bản hoặc ảnh của hộp (AC 5.1). Nội dung thông báo của hệ điều hành cũng không chứa văn bản của hộp.

## Thành phần dùng chung

Các thành phần này xuất hiện ở nhiều màn hình; bước Stitch và skill `futureboxes-ui` thiết kế một lần rồi dùng lại.

| Thành phần | Dùng ở | Mô tả |
|-----------|--------|-------|
| Biểu tượng loại và nhãn loại | `home`, `select-type`, `create-capsule`, `preview`, `open`, `archive`, `detail`, `locked-capsule-sheet` | 4 bộ nhận diện (Cảm xúc, Mục tiêu, Kỷ niệm, Quyết định), mỗi bộ có một biểu tượng và một màu riêng; luôn kèm tên loại. |
| Thẻ hộp | `home` | Biểu tượng + tên loại + đếm ngược hoặc "Sẵn sàng mở". Hai trạng thái: `locked`, `ready` (nổi bật hơn). |
| Dòng hộp | `archive` | Biểu tượng + tên loại + ngày tạo + ngày mở + hai dòng xem nhanh + nhãn câu trả lời; vuốt để xóa. |
| Văn bản đếm ngược | `home`, `locked-capsule-sheet` | Hiển thị theo AC 6.1/6.3, dùng một đồng hồ chung. |
| Nút chính | mọi màn hình | "Tiếp tục", "Xem trước", "Khóa hộp", "Hoàn tất", "Bắt đầu", "Tạo hộp"... Có trạng thái: mặc định, nhấn, vô hiệu, đang tải (vòng quay). |
| Nút phụ | nhiều màn hình | "Sửa", "Hủy", "Ở lại", "Đóng"; trọng lượng thị giác nhẹ hơn nút chính. |
| Nút nguy hiểm | `dialog-delete-capsule`, `capsule-detail`, `archive` | "Xóa", "Xóa hộp"; kiểu cảnh báo, không chỉ bằng màu. |
| Nút nổi | `home` | Nút (+) tạo hộp, 56 x 56 pt. |
| Thanh tiêu đề | mọi màn hình có tiêu đề | Nút quay lại + tiêu đề, ở giữa hoặc bên trái nhất quán. |
| Hộp thoại xác nhận | `dialog-*` | Tiêu đề + nội dung ngắn + hai nút (phụ ở trái, chính hoặc nguy hiểm ở phải); xếp dọc khi chữ lớn. |
| Tấm trượt đáy | `locked-capsule-sheet`, `unlock-time-picker`, `notification-primer` | Tay nắm kéo, nội dung, vùng phủ mờ; đóng bằng nút, chạm ngoài, kéo xuống, phím quay lại. |
| Thông báo ngắn (toast) | nhiều màn hình | Một dòng chữ, tối đa 2 dòng, tự biến mất sau 4 giây, có thể kèm một nút ("Thử lại"). Đọc qua vùng thông báo `polite`. |
| Biểu ngữ | `home`, `preview-capsule`, `reflection` | Dải thông tin hoặc lỗi nằm lại đến khi đóng/thử lại, có biểu tượng + chữ. |
| Trạng thái trống | `home`, `archive` | Hình minh họa + dòng chính + (dòng phụ) + nút. |
| Khối lỗi | `home`, `archive`, `launch` | Biểu tượng + câu lỗi + nút "Thử lại". |
| Khung chờ | `home`, `archive`, `capsule-detail` | Ô xám mờ nhấp nháy nhẹ, giữ nguyên kích thước thành phần thật. |
| Ô nhập có bộ đếm | `create-capsule` | Nhãn, ô nhập, bộ đếm "X/N", lỗi. Trạng thái: thường, tiêu điểm, cảnh báo (gần giới hạn), lỗi. |
| Thẻ chọn (nhóm lựa chọn đơn) | `select-type`, `reflection`, `unlock-time-picker` | Chạm để chọn, một lựa chọn nổi bật, có dấu tích/viền, không dựa vào màu. |
| Ảnh thu nhỏ | `create-capsule`, `preview`, `open`, `detail` | Ảnh vuông bo góc, kèm giữ chỗ lỗi "Không tải được ảnh". |
| Hình hộp thời gian | `onboarding`, `lock-animation`, `open-capsule`, `celebration`, trạng thái trống | Hình minh họa tách lớp (thân, nắp, ổ khóa, tia sáng) để làm hoạt ảnh, mang màu loại. |
| Chấm chỉ báo trang | `onboarding`, `photo-viewer` | Hàng chấm, chấm hiện tại giãn rộng. |

## Nội dung thông báo của hệ điều hành

Không phải màn hình của ứng dụng nhưng là một phần giao diện cần thống nhất (F7, AC 7.4):

| Thành phần | Nội dung |
|-----------|----------|
| Tiêu đề | "FutureBoxes" |
| Nội dung | "Hộp [Loại] của bạn đã sẵn sàng để mở!" với [Loại] là Cảm xúc, Mục tiêu, Kỷ niệm hoặc Quyết định; ví dụ "Hộp Mục tiêu của bạn đã sẵn sàng để mở!" |
| Dữ liệu kèm | `capsuleId` (không có văn bản/ảnh của hộp) |
| Chạm | Mở ứng dụng theo luồng F7 (xem sơ đồ điều hướng) |
| Android | Kênh thông báo riêng cho hộp thời gian, tên kênh "Hộp thời gian" (đề xuất) |

## Đối chiếu tiêu chí nghiệm thu (AC)

Mỗi AC có giao diện xuất hiện ở ít nhất một màn hình. AC không có giao diện (dữ liệu, hệ thống) ghi rõ.

| AC | Nơi thể hiện |
|----|--------------|
| 1.1, 1.2, 1.4 | Không có giao diện riêng (dữ liệu). Ảnh còn hiển thị đúng sau khi khởi động lại: `open-capsule.md`, `capsule-detail.md`. Lỗi khởi động/nâng cấp: `launch.md`. |
| 1.3 | Mọi màn hình hoạt động ngoại tuyến; không có màn hình nào yêu cầu mạng (ghi trong quy ước chung). |
| 2.1 | `home.md` (lưới 2 x 3, dòng "và N hộp khác đang chờ") |
| 2.2, 2.3, 2.4 | `home.md` (sắp xếp, cả `locked` và `ready`, thẻ hộp) |
| 2.5 | `home.md` → `open-capsule.md` |
| 2.6 | `locked-capsule-sheet.md` |
| 2.7 | `home.md` (nút nổi) |
| 2.8 | `home.md` (nút "Lưu trữ") → `archive.md` |
| 3.1–3.5 | `select-type.md` |
| 4.1, 4.2, 4.3, 4.4 | `create-capsule.md` |
| 4.5, 4.6 | `unlock-time-picker.md`, `create-capsule.md` (hàng thời điểm mở) |
| 4.7 | `preview-capsule.md` |
| 4.8 | `dialog-confirm-lock.md` |
| 4.9 | `dialog-discard-draft.md`, `create-capsule.md` |
| 5.1 | `locked-capsule-sheet.md` |
| 5.2, 5.3 | `home.md`, `locked-capsule-sheet.md` (không có thao tác sửa/xóa) |
| 5.4 | `lock-animation.md` |
| 5.5 | Không có giao diện (dữ liệu: `status = "locked"`) |
| 5.6 | Không có giao diện riêng (đặt lịch); xin quyền: `notification-primer.md` |
| 6.1, 6.2, 6.3 | `home.md`, `locked-capsule-sheet.md` |
| 6.4 | `home.md` (thẻ đổi sang "Sẵn sàng mở"), `locked-capsule-sheet.md` |
| 6.5 | Không có giao diện (hệ điều hành hiện thông báo; nhãn "Sẵn sàng mở" khi quay lại ứng dụng ở `home.md`) |
| 7.1 | `notification-primer.md` |
| 7.2, 7.3, 7.6 | Không có giao diện của ứng dụng (hệ điều hành) |
| 7.4 | Mục [Nội dung thông báo của hệ điều hành](#nội-dung-thông-báo-của-hệ-điều-hành) |
| 7.5 | `launch.md`, `open-capsule.md`, `capsule-detail.md`, `home.md` (quy tắc điều hướng) |
| 7.7 | Không áp dụng ở v1 |
| 8.1 | `open-capsule.md`, `locked-capsule-sheet.md` |
| 8.2 | `open-capsule.md` (hoạt ảnh mở) |
| 8.3, 8.5 | `open-capsule.md` |
| 8.4 | `open-capsule.md`, `photo-viewer.md` |
| 8.6 | `open-capsule.md` ("Tiếp tục"), `reflection.md`, `celebration.md` |
| 9.1–9.5 | `reflection.md` |
| 9.6 | `reflection.md` → `celebration.md` |
| 10.1–10.6 | `celebration.md` |
| 10.7 | `reflection.md` (ghi nhận), `celebration.md`, `capsule-detail.md` (đích đến), `open-capsule.md` (Kỷ niệm) |
| 11.1, 11.2, 11.3, 11.6 | `archive.md` |
| 11.4, 11.5, 11.7 | `capsule-detail.md` |
| 12.1, 12.2 | `dialog-delete-capsule.md` |
| 12.3 | `dialog-delete-capsule.md` (nội dung, dòng phụ về ảnh); xóa dữ liệu thuộc lớp nghiệp vụ |
| 12.4 | `archive.md`, `capsule-detail.md` (sau khi xóa) |
| 12.5 | `archive.md` (vuốt để xóa) |
| 13.1–13.4 | `onboarding.md`, `launch.md` |
| 13.5 | Ngoài phạm vi v1 (không có màn hình) |
| 14.1 | `home.md` |
| 14.2 | `archive.md` |
| 14.3, 14.4 | `home.md`, `archive.md` |

Câu chữ giao diện của PRD đã được dùng nguyên văn: "và N hộp khác đang chờ", "Sẵn sàng mở", "Hộp này sẽ mở vào [ngày giờ]", "Tạo hộp thời gian đầu tiên", "Chưa có hộp nào được mở", "Tạo ngày [ngày]", "Bỏ hộp đang soạn?", "Xóa hộp này? Thao tác không thể hoàn tác.", "Hộp [Loại] của bạn đã sẵn sàng để mở!", "Tiếp tục", "Khóa hộp", "Hoàn tất", "Có"/"Không", "Cảm xúc"/"Mục tiêu"/"Kỷ niệm"/"Quyết định", cùng các câu lỗi kiểm tra dữ liệu trong luồng F4.

## Quyết định đã chốt và giả định

**Quyết định đã chốt (2026-11-29):** người dùng đã duyệt toàn bộ 15 đề xuất dưới đây. Cột "Đề xuất" nay là quyết định. Riêng câu 6 (câu chữ mới): duyệt cùng thiết kế Stitch ở bước 2.3. Riêng câu 14: một chủ đề trước, cấu trúc token để thêm chủ đề sau; chọn sáng/tối ở bước 2.3. Mục 9 của từng tệp ghi các giả định kỹ thuật còn lại (GĐ-xx).

| # | Vấn đề | Quyết định | Tệp |
|---|---------|---------|-----|
| 1 | Hình thức "thông báo ngắn" khi chạm hộp `locked` (AC 2.6): tấm trượt đáy có đếm ngược chạy thật, hay thông báo nhỏ tự biến mất sau vài giây? | Tấm trượt đáy (đếm ngược sống động, dễ đọc cho trình đọc màn hình, không tự biến mất). | `locked-capsule-sheet.md` |
| 2 | Ẩn nút nổi (+) ở trạng thái trống của Màn hình Chính vì đã có nút "Tạo hộp" cùng chức năng? | Ẩn ở trạng thái trống, hiện khi có hộp. | `home.md` (GĐ-H1) |
| 3 | Sau khi khóa hộp: thay toàn bộ ngăn xếp tạo hộp bằng Màn hình Chính (nút quay lại ở Chính thoát ứng dụng)? | Có. | `lock-animation.md` (GĐ-LA1) |
| 4 | Màn hình giải thích xin quyền thông báo chỉ có nút "Tiếp tục" (không có "Để sau")? | Giữ một nút; người dùng vẫn từ chối được ở hộp thoại hệ điều hành. | `notification-primer.md` (GĐ-N1) |
| 5 | Biểu ngữ nhắc bật thông báo: hiện lại mỗi lần mở ứng dụng khi chưa có quyền, hay chỉ ngay sau khi khóa? | Hiện sau khi khóa hộp, đóng được bằng (x), không nhớ lựa chọn đã đóng giữa các lần mở. | `home.md` (GĐ-H3) |
| 6 | Câu chữ đề xuất chưa có trong PRD: giới thiệu 4 trang, giải thích xin quyền, lời nhắn ở biểu mẫu/lỗi, gợi ý câu hỏi loại Cảm xúc ("Bạn có cảm thấy tốt hơn không?"). | Duyệt cùng thiết kế Stitch ở bước 2.3; ghi nhận thay đổi vào bản này. | `onboarding.md`, `notification-primer.md`, `create-capsule.md` |
| 7 | Thang điểm 1–5 của loại Quyết định: sao kèm số, hai đầu có chữ "Thấp nhất"/"Cao nhất"? | Có (đáp ứng AC 9.3 "sao hoặc số"). | `reflection.md` (GĐ-R2) |
| 8 | Nút "Xóa hộp" ở Chi tiết đặt cuối nội dung hay thành biểu tượng ở thanh tiêu đề? | Cuối nội dung (giảm chạm nhầm). | `capsule-detail.md` (GĐ-CD1) |
| 9 | Có hiện thông báo ngắn "Đã xóa hộp" sau khi xóa? | Có. | `dialog-delete-capsule.md` (GĐ-X1) |
| 10 | Cho xem ảnh phóng to ngay ở biểu mẫu và Xem trước (PRD chỉ yêu cầu ở Mở hộp và Chi tiết)? | Có, chi phí nhỏ. | `photo-viewer.md` (GĐ-PV1) |
| 11 | Ở lựa chọn nhanh của thời điểm mở: chọn "1 tuần/1 tháng/1 năm" rồi phải chạm "Xong", hay đóng ngay? | Chạm "Xong" (cho phép xem dòng tóm tắt, đổi ý). | `unlock-time-picker.md` (GĐ-T1) |
| 12 | Hiệu ứng có âm thanh không? | Không ở v1. | `celebration.md` (GĐ-CE2) |
| 13 | Khóa hướng dọc cho toàn ứng dụng ở v1? | Có (khớp mục tiêu "tối ưu hướng dọc"; cấu hình ở `app.json`). | Quy ước chung |
| 14 | Chủ đề sáng/tối: thiết kế một chủ đề hay cả hai? (thuộc bước 2.3 nhưng ảnh hưởng khối lượng Stitch) | Một chủ đề trước, cấu trúc token để thêm chủ đề sau; chọn sáng/tối ở bước 2.3. | Bước 2.3 |
| 15 | Hộp ở trạng thái `ready` có biến thể hiển thị khi người dùng có nhiều hộp `ready` cùng lúc (ví dụ 6 thẻ cùng "thở")? | Giới hạn nhịp "thở" chỉ trên 3 thẻ `ready` đầu để tránh rối mắt và tiết kiệm pin. | `home.md` |
