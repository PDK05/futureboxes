# Luồng: Khóa hộp & đặt lịch thông báo

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: dữ liệu ở màn hình Xem trước đã hợp lệ). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: hộp đã nằm trong cơ sở dữ liệu với trạng thái `locked` và có thông báo hẹn giờ). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: ảnh thứ 3 không chép được vì bộ nhớ đầy). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Đặt lịch thông báo*: hẹn trước với hệ điều hành một thông báo sẽ tự hiện vào thời điểm định sẵn, ví dụ hẹn hiện "Hộp Mục tiêu của bạn đã sẵn sàng để mở!" lúc 8:00 ngày 01/12, kể cả khi ứng dụng đã tắt.
> - *Thông báo cục bộ*: thông báo do chính điện thoại tạo, không cần máy chủ hay mạng.
> - *Giao dịch / hoàn tác*: ghi hộp và các ảnh cùng lúc; nếu một phần lỗi thì hủy hết, không có hộp "lưu một nửa".
> - *Biểu ngữ*: dải thông tin nhỏ ở đầu màn hình, không chặn thao tác, ví dụ "Bật thông báo để biết khi hộp sẵn sàng".

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Xác nhận khóa, lưu hộp (ảnh vào hệ thống tệp, bản ghi vào SQLite) với trạng thái Đang khóa (`locked`), xin quyền và đặt lịch thông báo cục bộ, chạy hoạt ảnh hộp đóng lại. |
| **Tính năng PRD** | **F5** (chính), **F7** (AC 7.1, 7.2, 7.4: xin quyền và đặt lịch), F4 (AC 4.8: hộp thoại xác nhận), F1 (AC 1.1, 1.2: lưu cơ sở dữ liệu và ảnh) |
| **Tác nhân** | Người dùng, ứng dụng, SQLite, hệ thống tệp, dịch vụ thông báo của hệ điều hành |
| **Tiền điều kiện** | Đang ở màn hình Xem trước (F4) với dữ liệu hợp lệ, người dùng chạm "Khóa hộp". |
| **Hậu điều kiện** | Thành công: hộp có trong cơ sở dữ liệu với `status = locked`, ảnh nằm trong `documentDirectory/capsules/<id>/`, thông báo đã đặt lịch (nếu có quyền), người dùng ở màn hình Chính và thấy hộp mới. Thất bại: không có bản ghi, không có tệp thừa, biểu mẫu vẫn giữ dữ liệu. |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Chạm Khóa hộp ở màn hình Xem trước"]) --> CF{"Hộp thoại: Khóa hộp này?<br/>Bạn sẽ không thể xem, sửa, xóa đến ngày X"}
    CF -->|"Hủy"| PRE(["Ở lại màn hình Xem trước"])
    CF -->|"Khóa"| RV{"Kiểm tra lại: unlock_at vẫn ở tương lai?"}
    RV -->|"Không"| BF(["Về biểu mẫu F4,<br/>báo lỗi tại trường thời điểm"])
    RV -->|"Có"| BUSY["Vô hiệu nút, hiện trạng thái đang lưu"]
    BUSY --> ID["Tạo mã định danh hộp"]
    ID --> HAS{"Có ảnh?"}
    HAS -->|"Có"| CP["Nén từng ảnh: cạnh dài tối đa 2048 px, JPEG 80%<br/>lưu vào thư mục capsules/id"]
    CP --> CPOK{"Nén và lưu thành công?"}
    CPOK -->|"Không"| CLN["Xóa thư mục capsules/id"] --> FERR["Thông báo: Không lưu được ảnh,<br/>có thể bộ nhớ đầy. Thử lại hoặc bỏ bớt ảnh"] --> PRE
    CPOK -->|"Có"| TX
    HAS -->|"Không"| TX["Giao dịch: thêm bản ghi hộp trạng thái locked<br/>và các bản ghi ảnh"]
    TX --> TXOK{"Ghi cơ sở dữ liệu thành công?"}
    TXOK -->|"Không"| CLN2["Hoàn tác, xóa thư mục ảnh"] --> DERR["Thông báo: Không lưu được hộp, hãy thử lại"] --> PRE
    TXOK -->|"Có"| PERM{"Trạng thái quyền gửi thông báo"}
    PERM -->|"Chưa hỏi"| PRI["Giải thích ngắn vì sao cần thông báo,<br/>rồi hiện hộp thoại xin quyền của hệ điều hành"]
    PRI --> GR{"Cho phép?"}
    GR -->|"Có"| SCH
    GR -->|"Không"| NOPERM
    PERM -->|"Đã cấp"| SCH["Đặt lịch thông báo cục bộ<br/>kích hoạt đúng thời điểm unlock_at<br/>dữ liệu kèm mã hộp"]
    PERM -->|"Đã từ chối"| NOPERM["Ghi nhận không có thông báo,<br/>chuẩn bị biểu ngữ nhắc nhẹ"]
    SCH --> SOK{"Đặt lịch thành công?"}
    SOK -->|"Có"| SAVEID["Lưu notification_id vào hộp"]
    SOK -->|"Không"| RETRY["Để trống notification_id,<br/>F1 sẽ đặt lịch lại ở lần mở ứng dụng sau"]
    SAVEID --> ANI
    RETRY --> ANI
    NOPERM --> ANI["Hoạt ảnh hộp đóng lại và khóa"]
    ANI --> HOME(["Về màn hình Chính, hộp mới hiện với đếm ngược<br/>kèm biểu ngữ nếu chưa có quyền thông báo"])
```

### Tương tác giữa các thành phần

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant A as Ứng dụng
    participant FS as Hệ thống tệp
    participant DB as SQLite
    participant N as Thông báo của hệ điều hành
    U->>A: Xác nhận Khóa
    A->>A: Kiểm tra lại unlock_at
    A->>FS: Nén ảnh rồi lưu vào capsules/id
    FS-->>A: Thành công
    A->>DB: Mở giao dịch, thêm hộp locked, thêm ảnh, xác nhận giao dịch
    DB-->>A: Thành công
    A->>N: Kiểm tra hoặc xin quyền
    N-->>A: Đã cấp quyền
    A->>N: Đặt lịch thông báo tại unlock_at, kèm mã hộp
    N-->>A: notification_id
    A->>DB: Cập nhật notification_id cho hộp
    A->>U: Hoạt ảnh hộp đóng, về màn hình Chính
```

## 2. Mô tả các bước

1. **Xác nhận** (AC 4.8): hộp thoại nêu rõ ngày giờ mở và việc không thể xem/sửa/xóa sau khi khóa.
2. **Kiểm tra lại** thời điểm mở vì người dùng có thể ở màn hình Xem trước rất lâu (F4, E9).
3. **Lưu ảnh trước, cơ sở dữ liệu sau:** nén từng ảnh từ đường dẫn tạm (cạnh dài tối đa 2048 px, giữ tỉ lệ, không phóng to ảnh nhỏ hơn; mã hóa JPEG chất lượng 80%, AC 4.2) rồi lưu vào `documentDirectory/capsules/<id>/`, cơ sở dữ liệu chỉ lưu đường dẫn tương đối (AC 1.2). Ví dụ: ảnh 4000 x 3000 px được lưu thành 2048 x 1536 px; ảnh 1200 x 900 px giữ nguyên kích thước, chỉ chuyển sang JPEG. Lỗi ở bất kỳ bước nào → dọn tệp đã chép, không tạo bản ghi.
4. **Ghi cơ sở dữ liệu trong một giao dịch:** bản ghi hộp (`status = locked`, `created_at`, `unlock_at`, loại, văn bản, câu hỏi tự đánh giá) và bản ghi ảnh (AC 5.5).
5. **Quyền gửi thông báo** (AC 7.1): chỉ xin ở lần khóa đầu tiên, khi trạng thái quyền là "chưa hỏi". Trước hộp thoại của hệ điều hành có một màn hình giải thích ngắn.
6. **Đặt lịch** (AC 5.6, 7.2): kích hoạt theo thời điểm tuyệt đối `unlock_at`. Nội dung: tiêu đề "FutureBoxes", nội dung theo AC 7.4 "Hộp [Loại] của bạn đã sẵn sàng để mở!" với [Loại] là Cảm xúc / Mục tiêu / Kỷ niệm / Quyết định (vd. "Hộp Kỷ niệm của bạn đã sẵn sàng để mở!"), dữ liệu kèm `capsuleId`. Android dùng kênh thông báo riêng cho hộp thời gian.
7. **Hoạt ảnh** (AC 5.4): hộp đóng lại + khóa (Reanimated), khoảng 1–1,5 giây, chạm để bỏ qua. Hoạt ảnh chỉ chạy **sau khi** lưu thành công.
8. Về màn hình Chính, hộp mới hiện đúng vị trí theo `unlock_at`. Nếu chưa có quyền gửi thông báo: hiện biểu ngữ không chặn thao tác "Bật thông báo để biết khi hộp sẵn sàng" + nút "Mở Cài đặt".

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | `unlock_at` đã thành quá khứ lúc xác nhận | Không lưu, về biểu mẫu F4 với lỗi tại trường thời điểm. |
| E2 | Hết dung lượng khi chép ảnh | Xóa tệp đã chép, báo lỗi "Bộ nhớ đầy", giữ dữ liệu ở màn hình Xem trước, gợi ý bỏ bớt ảnh. |
| E3 | Ảnh gốc đã bị xóa khỏi thư viện sau khi chọn | Chép lỗi → báo ảnh không còn tồn tại, quay về biểu mẫu để bỏ ảnh đó. |
| E4 | Lỗi ghi cơ sở dữ liệu | Hoàn tác, xóa thư mục ảnh, báo lỗi, giữ dữ liệu. |
| E5 | Ứng dụng bị tắt đột ngột sau khi chép ảnh, trước khi xác nhận giao dịch | Không có bản ghi; thư mục ảnh thừa được dọn ở F1. |
| E6 | Ứng dụng bị tắt đột ngột sau khi ghi cơ sở dữ liệu, trước khi đặt lịch thông báo | Hộp đã `locked`; F1 đặt lịch lại khi mở ứng dụng. |
| E7 | Người dùng từ chối quyền gửi thông báo | Vẫn khóa thành công, hiện biểu ngữ nhắc nhẹ. Hộp vẫn thành Sẵn sàng (`ready`) đúng giờ trong ứng dụng. |
| E8 | Quyền đã bị từ chối từ trước | Không xin lại (hệ điều hành không hiện hộp thoại nữa); hiện biểu ngữ với nút "Mở Cài đặt". |
| E9 | Đặt lịch thông báo lỗi | Hộp vẫn `locked`, `notification_id` để trống; F1 đối soát và thử lại. |
| E10 | Vượt giới hạn thông báo chờ của hệ điều hành (iOS 64) | Nếu hộp mới gần hơn thông báo xa nhất đang có: hủy thông báo xa nhất, đặt lịch cho hộp mới. Ngược lại không đặt lịch, F1 xử lý sau. |
| E11 | Chạm "Khóa" nhiều lần | Nút bị vô hiệu ngay sau lần chạm đầu; thao tác lưu chỉ chạy một lần. |
| E12 | Người dùng thoát ứng dụng giữa hoạt ảnh | Dữ liệu đã lưu xong; lần sau mở ứng dụng vào màn hình Chính bình thường. |
| E13 | Bật "Giảm chuyển động" | Thay hoạt ảnh bằng hiệu ứng ngắn đơn giản (mờ dần + biểu tượng ổ khóa). |
| E14 | Android 12 trở lên hạn chế báo thức chính xác | Thông báo có thể đến trễ vài phút; trạng thái `ready` trong ứng dụng vẫn đúng giờ. Tra cấu hình cần thiết qua Context7 ở giai đoạn Lập trình. |
| E15 | Nén một ảnh bị lỗi (định dạng lạ, tệp hỏng) | Xử lý như chép lỗi: dọn thư mục `capsules/<id>/`, báo ảnh không lưu được, quay về Xem trước để bỏ ảnh đó. |
| E16 | Ảnh PNG có nền trong suốt | Sau khi chuyển JPEG, vùng trong suốt thành nền đặc (chấp nhận ở v1). |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ5.2:** v1 chỉ tiếng Việt. Nội dung thông báo: "Hộp [Loại] của bạn đã sẵn sàng để mở!" (AC 7.4). Không có chọn ngôn ngữ nên không cần đặt lịch lại thông báo khi đổi ngôn ngữ.
- **GĐ4.3 (áp dụng ở bước lưu ảnh):** nén cạnh dài tối đa 2048 px, JPEG chất lượng 80%.

### Giả định khác

- **GĐ5.1:** Lưu hộp thành công không phụ thuộc vào thông báo. Thông báo là "cố gắng tốt nhất"; màn hình Chính là nơi chính hiển thị trạng thái Sẵn sàng.
- **GĐ5.3:** Màn hình giải thích trước khi xin quyền gửi thông báo là đề xuất trải nghiệm, chỉ hiện một lần.
