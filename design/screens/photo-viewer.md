# Xem ảnh toàn màn hình

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Chụm để phóng to (pinch)*: đặt hai ngón lên màn hình rồi kéo ra xa nhau để phóng to, kéo lại gần để thu nhỏ.
> - *Chạm đúp*: chạm nhanh hai lần liên tiếp, ví dụ để phóng to/thu nhỏ nhanh.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình toàn màn hình hiện dạng phủ (nền tối) |
| **Mục đích** | Xem ảnh của hộp ở kích thước lớn, phóng to, chuyển giữa các ảnh. |
| **Tính năng / AC** | F8: AC 8.4 ("chạm để phóng to"); F11: AC 11.4 (xem lại chi tiết); F4: AC 4.7 (bổ sung ở Xem trước) |
| **Luồng liên quan** | `design/flows/F8-open-capsule.md`, `F11-archive.md` |

## 1. Bố cục

```
+--------------------------------+
| [x]                    2 / 3   |
|                                |
|                                |
|          [ Ảnh lớn ]           |
|                                |
|                                |
|            o  *  o             |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Nút đóng (x) | Dấu x góc trên bên trái | Đóng trình xem. |
| 2 | Bộ đếm ảnh | "2 / 3" (chỉ khi có từ 2 ảnh) | Tĩnh. |
| 3 | Vùng ảnh | Ảnh gốc đã lưu (tối đa 2048 px cạnh dài), vừa khít màn hình | Chụm phóng to/thu nhỏ; kéo di chuyển khi đã phóng to; chạm đúp phóng/thu. |
| 4 | Chấm chỉ báo | Một chấm mỗi ảnh (chỉ khi có từ 2 ảnh) | Chỉ hiển thị. |
| 5 | Giữ chỗ lỗi | "Không tải được ảnh" + biểu tượng ảnh vỡ | Khi tệp mất/hỏng (E4 của F8/F11). |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Vuốt ngang (khi chưa phóng to) | Chuyển sang ảnh trước/sau; ảnh đầu/cuối: nảy nhẹ. |
| Chụm hai ngón | Phóng to tối đa 4 lần, thu nhỏ về tối thiểu vừa khít. |
| Chạm đúp | Phóng 2 lần tại điểm chạm; chạm đúp lần nữa trở về vừa khít. |
| Kéo một ngón khi đã phóng to | Di chuyển ảnh trong giới hạn khung. |
| Chạm một lần vào nền | Ẩn/hiện nút đóng và bộ đếm (chế độ tập trung). |
| Chạm (x), vuốt xuống khi chưa phóng to, phím quay lại Android | Đóng, về màn hình trước (không đổi gì). |

Không có nút xóa/sửa ảnh trong trình xem (E10 của F12: không thể xóa từ đây).

## 4. Hoạt ảnh & phản hồi

- Mở: ảnh phóng từ vị trí ảnh thu nhỏ ra toàn màn hình 250 ms (hoạt ảnh chia sẻ hình nếu khả thi), nền mờ dần sang đen; đóng ngược lại.
- Vuốt xuống để đóng: ảnh thu nhỏ dần theo ngón tay và nền mờ theo, thả quá ngưỡng thì đóng, không thì bật về.
- Phóng/kéo: theo ngón tay trực tiếp, thả ra có quán tính nhẹ; dùng cử chỉ và hoạt ảnh Reanimated trên luồng giao diện để giữ 60 FPS.
- Không có phản hồi rung.
- Bật "Giảm chuyển động": mở/đóng bằng mờ dần, không phóng từ vị trí cũ.

## 5. Điều hướng

- **Vào từ:** `open-capsule.md`, `capsule-detail.md`, `preview-capsule.md`, `create-capsule.md` (chạm ảnh thu nhỏ; ở biểu mẫu chỉ để xem, đã có dấu x ở góc riêng).
- **Đi tới:** về màn hình đã mở.
- **Nút Quay lại:** đóng trình xem.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang tải ảnh | Vòng quay giữa màn hình trên nền đen; ảnh thu nhỏ đã có thì hiện trước, bản lớn thay thế khi tải xong (E9 của F8: ảnh gốc chỉ tải khi xem toàn màn hình). |
| Lỗi tải | "Không tải được ảnh" |
| Một ảnh | Không có bộ đếm và chấm chỉ báo. |
| Trống | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Nhãn ảnh: "Ảnh 2 trên 3". Chuyển ảnh bằng thao tác thay thế: nút "Ảnh trước" / "Ảnh sau" ẩn khỏi mắt nhưng có trong thứ tự tiêu điểm của trình đọc màn hình (vuốt ngang không phải cách duy nhất).
- Phóng to bằng cử chỉ có thêm phương án thay thế bằng nút "Phóng to"/"Thu nhỏ" cho trình đọc màn hình (đề xuất, không bắt buộc ở v1).
- Nút (x) vùng chạm 44 x 44 pt, nằm trong vùng an toàn phía trên (tránh tai thỏ); độ tương phản của nút trên nền ảnh: nút có nền bán trong suốt đen.
- Ảnh có tỉ lệ khác nhau (dọc, ngang, vuông): luôn vừa khít, không cắt, nền đen.
- Khi xoay ngang: ứng dụng khóa dọc ở v1, nên trình xem không xoay (giả định).

## 8. Ghi chú cho bước Stitch (2.3)

Một khung hình tối: ảnh ở giữa, nút (x) và "2 / 3" ở trên, chấm chỉ báo ở dưới. Một biến thể đã phóng to (không chấm). Một biến thể lỗi "Không tải được ảnh". Nền đen thuần, chữ trắng, tối giản để ảnh làm trung tâm.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-PV1 (đã chốt 2026-11-29):** Cho phép mở trình xem từ Xem trước và biểu mẫu (PRD chỉ yêu cầu ở Mở hộp và Chi tiết). Bổ sung nhỏ; có thể bỏ.
- **GĐ-PV2:** Giới hạn phóng tối đa 4 lần là đề xuất.
