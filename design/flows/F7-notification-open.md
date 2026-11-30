# Luồng: Nhận & chạm vào thông báo

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: đã có thông báo được hẹn cho hộp). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: người dùng đang ở màn hình Mở hộp của đúng hộp trong thông báo). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: chạm vào một thông báo cũ của hộp đã bị xóa). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Liên kết sâu (deep link)*: cách mở ứng dụng thẳng tới một màn hình cụ thể, ví dụ chạm thông báo thì vào ngay màn hình Mở hộp của hộp đó thay vì màn hình Chính.
> - *Khay thông báo*: vùng của hệ điều hành chứa các thông báo đã hiện, kéo từ đỉnh màn hình xuống để xem.
> - *Ngăn xếp điều hướng*: các màn hình xếp chồng; nút quay lại đưa về màn hình bên dưới, ví dụ Mở hộp nằm trên màn hình Chính.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Mô tả việc thông báo hiện ra khi đến `unlock_at` ở mọi trạng thái của ứng dụng (tiền cảnh, chạy nền, đã tắt hẳn) và cách điều hướng đúng khi người dùng chạm vào thông báo. |
| **Tính năng PRD** | **F7** (AC 7.3, 7.5, 7.6, 7.7), F6 (AC 6.5), F8 (màn hình đích) |
| **Tác nhân** | Người dùng, dịch vụ thông báo của hệ điều hành, ứng dụng |
| **Tiền điều kiện** | Hộp Đang khóa (`locked`) có thông báo đã đặt lịch (từ F5 hoặc F1 đối soát), người dùng đã cấp quyền gửi thông báo. |
| **Hậu điều kiện** | Người dùng ở màn hình phù hợp với trạng thái hiện tại của hộp: Mở hộp (F8), Chi tiết trong Lưu trữ (F11), hoặc màn hình Chính kèm lời nhắn. |

## 1. Sơ đồ

### Thông báo đến và người dùng chạm vào

```mermaid
sequenceDiagram
    participant OS as Thông báo của hệ điều hành
    actor U as Người dùng
    participant A as Ứng dụng
    participant DB as SQLite
    Note over OS: Đến thời điểm unlock_at
    alt Ứng dụng đang ở tiền cảnh
        OS->>A: Sự kiện đã nhận thông báo
        A->>DB: Cập nhật trạng thái ready
        A->>U: Biểu ngữ trong ứng dụng, thẻ đổi sang Sẵn sàng
    else Ứng dụng chạy nền hoặc đã tắt hẳn
        OS->>U: Hiện thông báo trên khay hệ thống
    end
    U->>OS: Chạm vào thông báo
    alt Ứng dụng đã tắt hẳn
        OS->>A: Khởi động ứng dụng
        A->>A: Luồng F1 khởi tạo cơ sở dữ liệu
        A->>OS: Lấy phản hồi thông báo gần nhất
    else Ứng dụng chạy nền hoặc ở tiền cảnh
        OS->>A: Sự kiện người dùng chạm thông báo
    end
    A->>DB: Đọc hộp theo capsuleId trong dữ liệu thông báo
    A->>U: Điều hướng theo trạng thái của hộp
```

### Quyết định điều hướng sau khi chạm

```mermaid
flowchart TD
    T(["Nhận phản hồi chạm thông báo"]) --> DUP{"Phản hồi này đã được xử lý?"}
    DUP -->|"Có"| IGN(["Bỏ qua"])
    DUP -->|"Không"| RDY{"Cơ sở dữ liệu đã sẵn sàng?"}
    RDY -->|"Chưa"| WAIT["Chờ F1 khởi tạo xong"] --> GET
    RDY -->|"Rồi"| GET["Đọc hộp theo capsuleId"]
    GET --> EX{"Hộp còn tồn tại?"}
    EX -->|"Không"| GONE["Về màn hình Chính, thông báo ngắn: Hộp này không còn tồn tại"]
    EX -->|"Có"| ST{"getStatus tại thời điểm hiện tại"}
    ST -->|"ready"| OPEN(["Luồng F8 Mở hộp<br/>màn hình Chính nằm dưới trong ngăn xếp"])
    ST -->|"opened"| ARC(["Chi tiết hộp trong Lưu trữ F11<br/>ngăn xếp: Chính, Lưu trữ, Chi tiết"])
    ST -->|"locked"| LCK["Về màn hình Chính, lời nhắn: Chưa đến giờ mở<br/>kèm đếm ngược"]
    GONE --> DIS["Đánh dấu đã xử lý,<br/>gỡ thông báo khỏi khay hệ thống"]
    OPEN --> DIS
    ARC --> DIS
    LCK --> DIS
```

## 2. Mô tả các bước

1. Đến `unlock_at`, hệ điều hành hiện thông báo "Hộp [Loại] của bạn đã sẵn sàng để mở!" (AC 7.4; v1 chỉ tiếng Việt, GĐ5.2) kể cả khi ứng dụng chạy nền hoặc đã tắt hẳn (AC 7.3, 7.6).
2. **Tiền cảnh:** ứng dụng vẫn hiện biểu ngữ thông báo (cấu hình bộ xử lý thông báo cho phép hiện khi ứng dụng đang mở) và cập nhật thẻ sang Sẵn sàng.
3. **Chạm vào thông báo** (AC 7.5): lấy `capsuleId` từ dữ liệu thông báo. Nếu ứng dụng đang tắt hẳn, phải chờ cơ sở dữ liệu sẵn sàng (F1) rồi mới điều hướng; bỏ qua phần giới thiệu ban đầu.
4. **Điều hướng theo trạng thái thực tế** (không dựa vào thời điểm thông báo): Sẵn sàng (`ready`) → F8; Đã mở (`opened`) → Chi tiết trong Lưu trữ; `locked` → màn hình Chính + lời nhắn; không tồn tại → màn hình Chính + thông báo ngắn.
5. Ngăn xếp điều hướng sau khi vào từ thông báo: màn hình Chính nằm dưới, để nút quay lại đưa về màn hình Chính. Riêng trường hợp `opened`: Chính → Lưu trữ → Chi tiết (quyết định đã chốt GĐ11.3, xem README), quay lại từ Chi tiết về danh sách Lưu trữ.
6. Sau khi xử lý, gỡ thông báo của hộp đó khỏi khay hệ thống.

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Chạm thông báo khi hộp đã được mở trước đó từ màn hình Chính | Vào Chi tiết hộp trong Lưu trữ. |
| E2 | Chạm thông báo khi hộp đã bị xóa (đã mở rồi xóa ở F12, thông báo cũ vẫn còn trong khay) | Về màn hình Chính, thông báo ngắn "Hộp này không còn tồn tại". F12 cũng gỡ thông báo đã hiện để giảm trường hợp này. |
| E3 | Chạm thông báo nhưng hộp vẫn `locked` (giờ hệ thống bị chỉnh lùi sau khi thông báo hiện) | Về màn hình Chính, hiện lời nhắn chưa đến giờ. |
| E4 | Thông báo thiếu `capsuleId` hoặc dữ liệu hỏng | Mở màn hình Chính bình thường. |
| E5 | Khi khởi động, cùng một phản hồi được nhận cả qua bộ lắng nghe sự kiện lẫn qua "phản hồi gần nhất" | Ghi nhớ mã phản hồi đã xử lý, chỉ điều hướng một lần. |
| E6 | Nhiều thông báo cùng lúc, người dùng chạm một cái | Điều hướng tới đúng hộp của thông báo đó; các thông báo khác giữ trong khay. |
| E7 | Đang ở giữa luồng tạo hộp (F4) thì chạm thông báo | Điều hướng tới hộp; nếu biểu mẫu có dữ liệu thì hỏi "Bỏ hộp đang soạn?" trước. |
| E8 | Đang ở giữa F8/F9 của hộp khác thì chạm thông báo | Hộp đang mở dở vẫn ở `ready` (chưa ghi nhận), điều hướng tới hộp mới. |
| E9 | Người dùng thu hồi quyền sau khi đã đặt lịch | Hệ điều hành không hiện thông báo. Màn hình Chính vẫn hiện Sẵn sàng. |
| E10 | Thiết bị tắt nguồn đúng lúc `unlock_at` | Tùy hệ điều hành, thông báo có thể hiện khi bật lại hoặc bị mất; F1 đối soát và màn hình Chính vẫn đúng. |
| E11 | Thông báo đến khi bật chế độ Không làm phiền | Hệ điều hành quyết định; ứng dụng không xử lý thêm. |
| E12 | Gỡ ứng dụng rồi cài lại | Hệ điều hành xóa thông báo cũ cùng ứng dụng; dữ liệu cũng mất (A4). |

## 4. Giả định

- **GĐ7.1:** AC 7.7 không áp dụng cho hộp `locked` (không xóa được). Hộp `opened` không còn thông báo chờ; F12 chỉ gỡ thông báo đã hiện trong khay.
- **GĐ7.2:** Thông báo không có nút thao tác riêng, chỉ chạm để mở.
