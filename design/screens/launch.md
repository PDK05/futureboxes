# Màn hình chờ & lỗi khởi động

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Màn hình chờ (splash)*: ảnh toàn màn hình hiện lúc ứng dụng đang nạp, ví dụ logo FutureBoxes trên nền một màu.
> - *Trạng thái lỗi toàn trang*: giao diện thay thế toàn bộ màn hình khi không thể tiếp tục, kèm nút để thử lại.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (không có điều hướng của người dùng) |
| **Mục đích** | Giữ màn hình chờ đến khi cơ sở dữ liệu sẵn sàng và đã biết màn hình đích; nếu khởi động thất bại thì hiện lỗi toàn trang có nút "Thử lại". |
| **Tính năng / AC** | F1 (AC 1.1, 1.3, 1.4), F6 (đồng bộ `locked` → `ready`), F7 (AC 7.5: mở từ thông báo), F13 (AC 13.1, 13.4) |
| **Luồng liên quan** | `design/flows/F1-app-launch.md`, `F13-onboarding.md`, `F7-notification-open.md` |

## 1. Bố cục

Trạng thái chờ (màn hình chờ gốc của hệ điều hành, chưa có thành phần tương tác):

```
+----------------------------+
|                            |
|                            |
|          [Logo]            |
|        FutureBoxes         |
|                            |
|                            |
+----------------------------+
```

Trạng thái lỗi toàn trang:

```
+----------------------------+
|                            |
|     [Hình minh họa lỗi]    |
|                            |
|   Không thể tải dữ liệu    |
|   (dòng giải thích ngắn)   |
|                            |
|        [ Thử lại ]         |
+----------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Màn hình chờ | Logo + tên "FutureBoxes" | Giữ nguyên đến khi xác định được màn hình đích (mục tiêu khởi động dưới 2 giây). Không có chữ tiến trình. |
| 2 | Hình minh họa lỗi | Biểu tượng hộp bị nứt hoặc dấu cảnh báo | Chỉ để trang trí, ẩn khỏi trình đọc màn hình. |
| 3 | Tiêu đề lỗi | "Không thể tải dữ liệu" | Cố định (PRD/luồng F1). |
| 4 | Dòng giải thích | Lỗi mở dữ liệu hoặc nâng cấp thất bại: "Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại." Lỗi phiên bản ứng dụng cũ hơn dữ liệu: "Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục." | Chọn câu theo loại lỗi (E1/E2 và E3 của luồng F1). |
| 5 | Nút "Thử lại" | "Thử lại" | Chạy lại từ bước mở cơ sở dữ liệu. Chỉ hiện với lỗi mở hoặc nâng cấp; với lỗi phiên bản (E3) thay bằng không có nút (người dùng phải cập nhật ứng dụng). |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Thử lại" | Nút chuyển sang trạng thái đang tải (vòng quay, vô hiệu), chạy lại việc khởi động. Thành công thì ẩn lỗi và điều hướng như bình thường; thất bại thì quay lại trạng thái lỗi. |
| Chạm nhanh nhiều lần "Thử lại" | Chỉ chạy một lần (nút vô hiệu trong lúc đang tải). |
| Bấm phím quay lại của Android ở trạng thái lỗi | Thoát ứng dụng (không có màn hình bên dưới). |

## 4. Hoạt ảnh & phản hồi

- Chuyển từ màn hình chờ sang màn hình đích: mờ dần khoảng 200 ms (không bắt buộc, có thể không có hoạt ảnh nếu ẩn màn hình chờ gốc đã mượt).
- Bật "Giảm chuyển động": bỏ mờ dần, đổi tức thì.
- Không dùng phản hồi rung.

## 5. Điều hướng

- **Vào từ:** người dùng mở ứng dụng hoặc chạm thông báo.
- **Đi tới (theo thứ tự ưu tiên):** màn hình mở từ thông báo (`open-capsule.md` hoặc `capsule-detail.md`, xem F7) → `onboarding.md` nếu chưa xem giới thiệu → `home.md`.
- **Nút Quay lại:** không có.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang tải | Màn hình chờ gốc (không thêm vòng quay). Nếu việc nâng cấp dữ liệu kéo dài hơn khoảng 1 giây, hiện thêm dòng nhỏ dưới logo: "Đang chuẩn bị dữ liệu..." (giả định, xem mục 9). |
| Lỗi mở cơ sở dữ liệu / nâng cấp lỗi | Lỗi toàn trang như mục 1, có "Thử lại". |
| Lỗi phiên bản cũ hơn dữ liệu | Lỗi toàn trang, không có "Thử lại", dòng giải thích yêu cầu cập nhật. |
| Trống | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Lỗi toàn trang: tiêu đề đọc trước, rồi dòng giải thích, rồi nút. Khi lỗi hiện ra, chuyển tiêu điểm của trình đọc màn hình vào tiêu đề (vai trò thông báo, `accessibilityLiveRegion` ở mức "assertive" trên Android).
- Nút "Thử lại" cao tối thiểu 44 pt, rộng tối thiểu 120 pt; nhãn trợ năng "Thử lại tải dữ liệu".
- Văn bản giữ cân đối khi phóng chữ đến 200%: căn giữa, cho phép xuống nhiều dòng, không cắt chữ.
- Tương phản chữ/nền tối thiểu 4,5:1.
- Tôn trọng vùng an toàn (tai thỏ, thanh điều hướng) cho phần nút.

## 8. Ghi chú cho bước Stitch (2.3)

Hai khung hình dọc: (a) màn hình chờ: logo ở giữa, nền đơn sắc, không chữ khác; (b) lỗi toàn trang: hình minh họa ở khoảng 1/3 phía trên, tiêu đề, một dòng giải thích, một nút chính. Giọng điệu trấn an, không đổ lỗi cho người dùng. Màn hình chờ nên đồng bộ với màn hình chờ cấu hình trong `app.json`.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-L1 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Dòng giải thích lỗi và câu "Đang chuẩn bị dữ liệu..." không có trong PRD; là đề xuất câu chữ.
- **GĐ-L2:** Với lỗi E3 (ứng dụng cũ hơn dữ liệu) không có nút "Thử lại" vì thử lại không giúp ích.
