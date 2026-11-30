# Luồng: Chọn loại hộp thời gian

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: người dùng vừa chạm nút (+)). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: đã chọn loại Mục tiêu và đang ở biểu mẫu nhập nội dung). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: chạm Tiếp tục hai lần thật nhanh). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Câu hỏi tự đánh giá*: câu hỏi người dùng tự đặt lúc tạo hộp để trả lời lúc mở (PRD gọi là "reflection"), ví dụ "Bạn đã giảm được 3 kg chưa?".

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Bước đầu của luồng tạo hộp: người dùng chọn 1 trong 4 loại. Loại quyết định có câu hỏi tự đánh giá hay không và kiểu trả lời. |
| **Tính năng PRD** | **F3** |
| **Tác nhân** | Người dùng |
| **Tiền điều kiện** | Người dùng chạm nút nổi (+) hoặc nút tạo hộp ở trạng thái trống của màn hình Chính (F2). |
| **Hậu điều kiện** | Đã chọn một loại và chuyển sang biểu mẫu tạo hộp (F4), hoặc quay về màn hình Chính. Chưa có gì được ghi vào cơ sở dữ liệu. |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Từ màn hình Chính: nút nổi hoặc nút tạo hộp"]) --> SCR["Hiện 4 lựa chọn: biểu tượng, màu, mô tả ngắn<br/>nút Tiếp tục bị vô hiệu"]
    SCR --> ACT{"Người dùng thao tác"}
    ACT -->|"Chạm một loại"| SEL["Làm nổi bật loại vừa chọn,<br/>bỏ nổi bật loại cũ, bật nút Tiếp tục"]
    SEL --> ACT
    ACT -->|"Chạm Tiếp tục khi chưa chọn"| ACT
    ACT -->|"Chạm Tiếp tục khi đã chọn"| F4(["Luồng F4 Biểu mẫu tạo hộp<br/>kèm loại đã chọn"])
    ACT -->|"Quay lại hoặc Đóng"| HOME(["Về màn hình Chính"])
```

## 2. Mô tả các bước

1. Hiện 4 loại, mỗi loại có biểu tượng, màu riêng và mô tả (AC 3.1, 3.2):
   - **Cảm xúc** (`emotion`): ghi lại cảm xúc hiện tại; tự đánh giá Có/Không.
   - **Mục tiêu** (`goal`): đặt mục tiêu; tự đánh giá Có/Không.
   - **Kỷ niệm** (`memory`): lưu giữ khoảnh khắc; không có câu hỏi tự đánh giá.
   - **Quyết định** (`decision`): ghi lại quyết định; tự đánh giá bằng điểm 1–5.
2. Chạm một loại → làm nổi bật; chạm loại khác → chuyển sang loại đó (AC 3.3). Chỉ chọn được một loại.
3. Nút **Tiếp tục** bị vô hiệu khi chưa chọn (AC 3.5), được bật khi đã chọn → sang F4 (AC 3.4).

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Chưa chọn loại mà chạm Tiếp tục | Nút bị vô hiệu, không phản hồi. |
| E2 | Từ biểu mẫu F4 quay lại để đổi loại | Màn hình giữ loại đã chọn trước; dữ liệu biểu mẫu được giữ theo quy tắc của F4 (xem F4, E10). |
| E3 | Chạm Tiếp tục hai lần thật nhanh | Chỉ điều hướng một lần. |
| E4 | Ứng dụng bị tắt đột ngột ở bước này | Không có dữ liệu cần lưu; lần mở sau vào màn hình Chính. |

## 4. Giả định

- **GĐ3.1:** Không chọn sẵn loại mặc định (để AC 3.5 có ý nghĩa).
