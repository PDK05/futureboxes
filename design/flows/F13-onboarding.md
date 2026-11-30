# Luồng: Giới thiệu ban đầu

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: đây là lần đầu mở ứng dụng). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: cờ "đã xem giới thiệu" được lưu, lần sau vào thẳng màn hình Chính). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: ứng dụng bị tắt khi đang ở trang 2 của phần giới thiệu). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Cờ đã xem giới thiệu*: một giá trị đúng/sai lưu trong máy, ví dụ bằng "đúng" thì lần sau không hiện giới thiệu nữa.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Giới thiệu khái niệm "hộp thời gian" và cách dùng cho người dùng mới, đồng thời cảnh báo dữ liệu chỉ lưu trữ trên thiết bị. |
| **Tính năng PRD** | **F13** |
| **Tác nhân** | Người dùng mới |
| **Tiền điều kiện** | Luồng F1 xác định cờ đã xem giới thiệu chưa được bật. |
| **Hậu điều kiện** | Cờ đã xem giới thiệu được bật; người dùng ở màn hình Chính. Các lần mở sau đi thẳng vào màn hình Chính. |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Từ luồng F1: chưa xem giới thiệu"]) --> SL1["Trang 1: Hộp thời gian là gì"]
    SL1 --> ACT{"Người dùng thao tác"}
    ACT -->|"Vuốt hoặc chạm Tiếp"| NEXT{"Còn trang tiếp theo?"}
    NEXT -->|"Có"| SLN["Trang kế tiếp:<br/>2. Bốn loại hộp thời gian<br/>3. Khóa, đếm ngược và nhận thông báo<br/>4. Dữ liệu chỉ lưu trên máy"]
    SLN --> ACT
    NEXT -->|"Không, đang ở trang cuối"| CTA{"Chọn nút ở trang cuối"}
    ACT -->|"Vuốt ngược"| PREV["Trang trước"] --> ACT
    ACT -->|"Bỏ qua"| SAVE
    CTA -->|"Bắt đầu"| SAVE["Lưu cờ đã xem giới thiệu"]
    SAVE --> OK{"Lưu thành công?"}
    OK -->|"Có"| HOME(["Luồng F2 màn hình Chính"])
    OK -->|"Không"| WARN["Vẫn vào màn hình Chính,<br/>lần mở sau sẽ hiện lại giới thiệu"] --> HOME
```

## 2. Mô tả các bước

1. Hiển thị 3–4 trang ngắn, tập trung vào hình ảnh (AC 13.2), có chấm chỉ báo trang.
2. Nút **Bỏ qua** có ở mọi trang (AC 13.3) → lưu cờ và vào màn hình Chính.
3. Trang cuối có nút **Bắt đầu** → lưu cờ và vào màn hình Chính.
4. Trang cuối nêu rõ: dữ liệu chỉ lưu trên thiết bị, gỡ ứng dụng sẽ mất toàn bộ hộp thời gian (biện pháp giảm rủi ro "mất dữ liệu khi gỡ ứng dụng", PRD 5.4).
5. Sau khi lưu cờ, giới thiệu không hiện lại (AC 13.4).

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Ứng dụng bị tắt đột ngột hoặc chuyển nền giữa chừng | Cờ chưa lưu → lần mở sau hiện lại từ trang 1. |
| E2 | Lưu cờ thất bại (lỗi cơ sở dữ liệu) | Không chặn người dùng, vẫn vào màn hình Chính; lần sau hiện lại giới thiệu. |
| E3 | Lần mở đầu tiên là từ thông báo | Thực tế không xảy ra (thông báo chỉ có sau khi đã tạo hộp, tức đã qua giới thiệu). Nếu xảy ra, ưu tiên điều hướng tới hộp (luồng F7). |
| E4 | Người dùng bật "Giảm chuyển động" trong cài đặt trợ năng | Chuyển trang bằng hiệu ứng mờ dần đơn giản hoặc không có hoạt ảnh. |
| E5 | Gỡ ứng dụng rồi cài lại | Dữ liệu và cờ mất → giới thiệu hiện lại (hành vi đúng). |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ13.1:** v1 không làm màn hình Cài đặt. AC 13.5 (xem lại giới thiệu từ Cài đặt) được ghi "Ngoài phạm vi v1" trong PRD. Không còn đường nào để xem lại giới thiệu sau khi đã lưu cờ (trừ khi gỡ và cài lại ứng dụng, E5).

### Giả định khác

- **GĐ13.2:** Không xin quyền gửi thông báo trong phần giới thiệu; xin khi khóa hộp đầu tiên (AC 7.1, xem luồng F5).
- **GĐ13.3:** Trang cuối chỉ có nút "Bắt đầu" đưa về màn hình Chính (màn hình Chính khi trống đã có nút tạo hộp, luồng F2).
