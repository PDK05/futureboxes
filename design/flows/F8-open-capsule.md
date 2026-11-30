# Luồng: Mở hộp thời gian

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: hộp đang ở trạng thái Sẵn sàng). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: người dùng đã đọc nội dung và sang bước tự đánh giá). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: một tệp ảnh của hộp đã bị mất). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Hoạt ảnh*: chuyển động trên giao diện, ví dụ nắp hộp bật mở trong 1–2 giây.
> - *Ghi nhận mở hộp*: thời điểm ứng dụng chuyển hộp sang `opened`; ở luồng này chưa ghi nhận, thực hiện ở F9.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Mở hộp Sẵn sàng (`ready`) với hoạt ảnh hộp mở ra, hiển thị toàn bộ nội dung, rồi chuyển sang bước tự đánh giá (Cảm xúc, Mục tiêu, Quyết định) hoặc hiệu ứng hoài niệm (Kỷ niệm). |
| **Tính năng PRD** | **F8** (chính), F5 (AC 5.1: chặn hộp đang khóa) |
| **Tác nhân** | Người dùng |
| **Tiền điều kiện** | Chạm thẻ `ready` ở màn hình Chính (F2) hoặc chạm vào thông báo (F7). |
| **Hậu điều kiện** | Người dùng đã xem nội dung và chạm "Tiếp tục" → chuyển sang F9 (Kỷ niệm: nhánh Kỷ niệm của F9, kết thúc ở màn hình Chi tiết). Hộp **vẫn ở `ready`** cho tới khi được ghi nhận ở F9 (GĐ8.1). |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Từ màn hình Chính hoặc thông báo, kèm capsuleId"]) --> LD["Đọc hộp và danh sách ảnh từ cơ sở dữ liệu"]
    LD --> EX{"Đọc thành công và hộp còn tồn tại?"}
    EX -->|"Không"| ERR(["Về màn hình Chính, thông báo lỗi ngắn"])
    EX -->|"Có"| ST{"getStatus tại thời điểm hiện tại"}
    ST -->|"locked"| BL(["Về màn hình Chính, lời nhắn chưa đến giờ"])
    ST -->|"opened"| AR(["Chi tiết hộp trong Lưu trữ F11"])
    ST -->|"ready"| ANI["Hoạt ảnh hộp mở ra 1 đến 2 giây<br/>chạm để bỏ qua"]
    ANI --> CT["Màn hình nội dung:<br/>biểu tượng loại, Tạo ngày ...,<br/>văn bản đầy đủ, ảnh nếu có"]
    CT --> ACT{"Người dùng thao tác"}
    ACT -->|"Chạm ảnh"| ZM["Xem ảnh toàn màn hình, chụm để phóng to,<br/>vuốt qua lại giữa các ảnh"] --> ACT
    ACT -->|"Quay lại"| BK(["Về màn hình Chính, hộp vẫn ready"])
    ACT -->|"Tiếp tục"| TY{"Loại hộp"}
    TY -->|"Cảm xúc, Mục tiêu, Quyết định"| REF(["Luồng F9 Tự đánh giá"])
    TY -->|"Kỷ niệm"| MEM(["Luồng F9 nhánh Kỷ niệm:<br/>ghi nhận opened, hiệu ứng hoài niệm,<br/>rồi màn hình Chi tiết của hộp"])
```

## 2. Mô tả các bước

1. **Kiểm tra trạng thái** (AC 8.1): chỉ hộp `ready` mới vào được. Kiểm tra lại khi mở màn hình, không dựa vào màn hình trước.
2. **Hoạt ảnh mở hộp** (AC 8.2): Reanimated, 1–2 giây, chạm để bỏ qua. Nếu bật "Giảm chuyển động" thì dùng hiệu ứng mờ dần ngắn.
3. **Nội dung** (AC 8.3–8.5): văn bản đầy đủ, giữ nguyên xuống dòng; ảnh dạng thu nhỏ, chạm để xem toàn màn hình và phóng to; dòng "Tạo ngày [ngày tạo]", biểu tượng và tên loại. Có thể thêm dòng "Đã chờ X ngày".
4. **Chuyển tiếp** (AC 8.6): nút "Tiếp tục" ở cuối nội dung. Cảm xúc / Mục tiêu / Quyết định → F9. Kỷ niệm → ghi nhận Đã mở (`opened`) ngay khi chạm "Tiếp tục" + hiệu ứng hoài niệm (F9, nhánh Kỷ niệm) → màn hình Chi tiết của hộp vừa mở (GĐ9.4).

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Hộp vẫn `locked` (liên kết sai, giờ hệ thống bị chỉnh lùi) | Chặn, về màn hình Chính với lời nhắn chưa đến giờ, không hiện nội dung. |
| E2 | Hộp đã `opened` | Chuyển sang Chi tiết hộp trong Lưu trữ. |
| E3 | Hộp không tồn tại / lỗi đọc cơ sở dữ liệu | Về màn hình Chính, thông báo ngắn "Không mở được hộp". |
| E4 | Tệp ảnh bị mất hoặc hỏng | Hiện ảnh giữ chỗ "Không tải được ảnh" tại vị trí đó; phần còn lại hiển thị bình thường. |
| E5 | Văn bản dài 2000 ký tự | Màn hình nội dung cuộn được; nút Tiếp tục ở cuối hoặc cố định ở đáy màn hình. |
| E6 | Người dùng quay lại giữa chừng hoặc ứng dụng bị tắt đột ngột khi đang xem | Không có gì được ghi; hộp vẫn `ready`, lần sau mở lại từ đầu (có hoạt ảnh). |
| E7 | Chạm liên tục khi hoạt ảnh đang chạy | Lần chạm đầu bỏ qua hoạt ảnh; không kích hoạt nút phía sau. |
| E8 | Mở cùng một hộp hai lần (từ màn hình Chính và từ thông báo gần như đồng thời) | Mỗi hộp chỉ có một màn hình Mở hộp trong ngăn xếp điều hướng. |
| E9 | Ảnh rất lớn làm chậm | Hiện ảnh thu nhỏ; ảnh gốc chỉ tải khi xem toàn màn hình. |

## 4. Quyết định đã chốt (2026-11-29)

- **GĐ8.1:** Hộp chuyển `opened` khi chạm "Hoàn tất" ở bước tự đánh giá (F9); với Kỷ niệm là khi chạm "Tiếp tục" ở màn hình nội dung. Xem nội dung rồi thoát giữa chừng thì hộp vẫn `ready` và vẫn hiện trên màn hình Chính (AC 10.7).
- **GĐ8.2:** Kỷ niệm không có câu hỏi tự đánh giá nhưng vẫn có hiệu ứng hoài niệm, sau đó vào màn hình Chi tiết của hộp (AC 8.6 và AC 10.4 đã thống nhất trong PRD).
- **GĐ9.4 (áp dụng cho nhánh Kỷ niệm):** đích đến sau hiệu ứng là màn hình Chi tiết, không phải danh sách Lưu trữ.
