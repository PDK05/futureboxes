# Luồng: Lưu trữ (hộp đã mở)

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: có hộp đã mở, hoặc người dùng chạm nút Lưu trữ). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: người dùng đã xem lại được nội dung và câu trả lời). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: Lưu trữ có hàng trăm hộp). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Tải theo trang*: lấy dữ liệu từng phần khi người dùng cuộn, ví dụ mỗi lần 20 hộp, để danh sách dài vẫn mượt.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Hiển thị danh sách mọi hộp Đã mở (`opened`), mới mở nhất trước; xem lại chi tiết gồm nội dung, ảnh và câu trả lời tự đánh giá; là nơi bắt đầu thao tác xóa (F12). |
| **Tính năng PRD** | **F11** (chính), F14 (trạng thái trống của Lưu trữ), F12 (điểm vào thao tác xóa) |
| **Tác nhân** | Người dùng |
| **Tiền điều kiện** | Người dùng chạm nút Lưu trữ ở màn hình Chính (F2) → vào danh sách; hoặc vừa hoàn tất F9 / chạm thông báo của hộp đã mở (F7) → vào thẳng Chi tiết của hộp đó (danh sách Lưu trữ nằm ngay dưới trong ngăn xếp). |
| **Hậu điều kiện** | Người dùng đã xem danh sách / chi tiết; không có dữ liệu nào thay đổi (trừ khi đi tiếp sang F12). |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Vào màn hình Lưu trữ từ màn hình Chính"]) --> Q["Truy vấn hộp opened<br/>sắp xếp opened_at giảm dần, tải theo trang"]
    S2(["Từ F9 sau hiệu ứng, hoặc từ F7 với hộp opened"]) --> DT
    Q --> QOK{"Truy vấn thành công?"}
    QOK -->|"Không"| ERR["Trạng thái lỗi: Không tải được Lưu trữ<br/>nút Thử lại"]
    ERR -->|"Thử lại"| Q
    QOK -->|"Có"| EMP{"Có hộp nào?"}
    EMP -->|"Không"| EST["Trạng thái trống F14:<br/>hình minh họa + Chưa có hộp nào được mở<br/>nút Tạo hộp thời gian"]
    EST -->|"Chạm nút"| CR(["Luồng F3 Chọn loại hộp"])
    EMP -->|"Có"| LIST["Danh sách cuộn được, mỗi dòng:<br/>biểu tượng loại, ngày tạo, ngày mở,<br/>2 dòng đầu văn bản"]
    LIST --> ACT{"Người dùng thao tác"}
    ACT -->|"Cuộn tới cuối"| MORE["Tải thêm trang kế tiếp"] --> LIST
    ACT -->|"Chạm một dòng"| DT["Chi tiết hộp: văn bản đầy đủ, ảnh,<br/>câu hỏi và câu trả lời chỉ xem, ngày tạo, ngày mở"]
    DT -->|"Chạm ảnh"| ZM["Xem ảnh toàn màn hình, phóng to"] --> DT
    DT -->|"Chạm Xóa"| DEL(["Luồng F12 Xóa hộp"])
    ACT -->|"Vuốt sang trái một dòng"| DEL
    DT -->|"Quay lại"| Q
    ACT -->|"Quay lại"| HOME(["Về màn hình Chính"])
```

## 2. Mô tả các bước

1. **Truy vấn** (AC 11.1, 11.2): chỉ hộp `status = opened`, sắp xếp `opened_at` giảm dần. Tải theo trang (ví dụ 20 hộp mỗi lần) để danh sách dài vẫn mượt (AC 11.6).
2. **Mỗi dòng** (AC 11.3): biểu tượng + màu loại, "Tạo ngày …", "Mở ngày …", hai dòng đầu văn bản (phần dư thay bằng dấu "…"). Có thể kèm câu trả lời rút gọn (ví dụ "Có" hoặc "4/5").
3. **Chi tiết** (AC 11.4, 11.5): toàn bộ văn bản, ảnh (chạm để phóng to), câu hỏi và câu trả lời (ví dụ "Bạn đã đạt mục tiêu chưa? — Có"; Quyết định hiện số sao đã chọn). Kỷ niệm không có phần câu hỏi. Không có hoạt ảnh mở hộp khi xem lại. Câu trả lời chỉ để xem, không có thao tác sửa (AC 11.7).
   - Vào thẳng Chi tiết từ F9 (sau hiệu ứng) hoặc từ F7 (hộp `opened`): ngăn xếp được dựng thành Chính → Lưu trữ → Chi tiết, nên quay lại từ Chi tiết về danh sách Lưu trữ (danh sách được tải mới khi hiện ra).
4. **Xóa:** nút Xóa trong Chi tiết, hoặc vuốt sang trái trên dòng (AC 12.5) → luồng F12.
5. **Trạng thái trống** (AC 14.2–14.4): hình minh họa + "Chưa có hộp nào được mở" + nút tạo hộp dẫn tới F3.

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Người dùng chưa mở hộp nào (Lưu trữ trống, nhưng màn hình Chính có thể vẫn có hộp đang khóa) | Hiện trạng thái trống với hình minh họa và nút tạo hộp. |
| E2 | Lưu trữ có hàng trăm hộp | Tải theo trang khi cuộn; danh sách dùng cơ chế chỉ vẽ các dòng đang hiển thị. |
| E3 | Truy vấn lỗi | Trạng thái lỗi kèm nút "Thử lại". |
| E4 | Tệp ảnh của một hộp bị mất | Chi tiết hiện ảnh giữ chỗ "Không tải được ảnh"; phần còn lại bình thường. |
| E5 | Hai hộp có cùng `opened_at` | Sắp xếp phụ theo `created_at` giảm dần để thứ tự ổn định. |
| E6 | Văn bản ngắn hơn hai dòng hoặc chỉ có xuống dòng ở đầu | Phần xem nhanh bỏ khoảng trắng/xuống dòng đầu, hiển thị phần chữ đầu tiên. |
| E7 | Vào Chi tiết ngay sau F9, rồi quay lại danh sách | Chi tiết đọc dữ liệu mới từ cơ sở dữ liệu (có câu trả lời vừa lưu); danh sách được tải lại nên hộp vừa mở nằm đầu. |
| E10 | Vào thẳng Chi tiết (từ F9/F7) nhưng đọc hộp lỗi hoặc hộp không còn | Hiện danh sách Lưu trữ kèm thông báo ngắn "Không mở được hộp". |
| E8 | Vừa xóa xong một hộp (F12) | Dòng đó biến mất khỏi danh sách; nếu là hộp cuối cùng thì hiện trạng thái trống. |
| E9 | Hộp thuộc dữ liệu cũ không có câu trả lời (ví dụ ghi nhận bị lỗi giữa chừng ở phiên bản trước) | Hiện "Chưa có câu trả lời" thay vì để trống. *Không xảy ra ở lược đồ v1* (CSDL bắt buộc hộp `opened` loại Cảm xúc/Mục tiêu/Quyết định có câu trả lời, `design/ERD.md` Q2); giữ giao diện dự phòng phòng dữ liệu hỏng. |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ9.2:** Không cho sửa câu trả lời trong Lưu trữ (AC 11.7).
- **GĐ9.4:** Sau hiệu ứng ở F9 (kể cả nhánh Kỷ niệm), ứng dụng mở thẳng màn hình Chi tiết của hộp vừa mở.
- **GĐ11.3:** Chi tiết luôn nằm trên danh sách Lưu trữ trong ngăn xếp (Chính → Lưu trữ → Chi tiết), để nút quay lại và thao tác xóa (F12) có cùng một hành vi dù vào từ đâu.

### Giả định khác

- **GĐ11.1:** Lưu trữ chỉ có danh sách và chi tiết; không tìm kiếm, không lọc (ngoài phạm vi v1, PRD 5.3).
- **GĐ11.2:** Màn hình Chi tiết dùng chung cho cả ba đường vào: từ danh sách, từ F9 sau hiệu ứng và từ thông báo (F7).
