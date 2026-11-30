# Luồng: Khởi động ứng dụng & truy cập dữ liệu

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: ứng dụng đã được cài). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: cơ sở dữ liệu sẵn sàng và người dùng đang ở màn hình Chính). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: ứng dụng bị tắt đúng lúc đang lưu ảnh). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Nâng cấp lược đồ (migration)*: thay đổi cấu trúc cơ sở dữ liệu khi cập nhật ứng dụng mà giữ dữ liệu cũ, ví dụ bản 1.1 thêm cột mới nhưng hộp tạo ở bản 1.0 vẫn còn.
> - *Giao dịch*: nhóm thao tác ghi thành công tất cả hoặc không ghi gì, ví dụ nâng cấp lỗi giữa chừng thì dữ liệu trở về như cũ (*hoàn tác*).
> - *Đối soát lịch thông báo*: so danh sách hộp đang khóa với danh sách thông báo đã hẹn trong hệ điều hành rồi sửa cho khớp, ví dụ hộp nào chưa có thông báo thì hẹn lại.
> - *Dữ liệu thừa (mồ côi)*: tệp còn trên máy nhưng không còn bản ghi nào trỏ tới, ví dụ ảnh đã chép nhưng hộp chưa kịp lưu.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Mô tả trình tự từ lúc mở ứng dụng đến khi vào màn hình đầu tiên: khởi tạo cơ sở dữ liệu SQLite, nâng cấp lược đồ (migration), dọn dữ liệu thừa, đồng bộ trạng thái hộp thời gian, đối soát lịch thông báo, quyết định điều hướng (Giới thiệu ban đầu / màn hình Chính / hộp thời gian được mở từ thông báo). |
| **Tính năng PRD** | **F1** (chính), F6 (đồng bộ `locked` → `ready`), F7 (đối soát lịch thông báo, mở ứng dụng từ thông báo khi ứng dụng đang tắt hẳn), F13 (kiểm tra cờ đã xem giới thiệu) |
| **Tác nhân** | Người dùng, ứng dụng, hệ điều hành, cơ sở dữ liệu SQLite, hệ thống tệp |
| **Tiền điều kiện** | Ứng dụng đã được cài trên thiết bị. Không cần kết nối mạng. |
| **Hậu điều kiện** | Cơ sở dữ liệu ở phiên bản lược đồ mới nhất; trạng thái mọi hộp thời gian khớp với thời gian hiện tại; mỗi hộp Đang khóa (`locked`) có một thông báo đã đặt lịch (nếu có quyền truy cập); người dùng ở đúng màn hình. |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Người dùng mở ứng dụng<br/>hoặc chạm vào thông báo"]) --> SP["Hiện màn hình chờ"]
    SP --> DB["Mở cơ sở dữ liệu SQLite"]
    DB --> DBOK{"Mở thành công?"}
    DBOK -->|"Không"| ERR["Màn hình lỗi: Không thể tải dữ liệu<br/>nút Thử lại"]
    ERR -->|"Thử lại"| DB
    DBOK -->|"Có"| MIG{"Phiên bản lược đồ thấp hơn bản hiện tại?"}
    MIG -->|"Có"| RUNM["Chạy lần lượt các bước nâng cấp lược đồ<br/>trong giao dịch"]
    RUNM --> MIGOK{"Nâng cấp thành công?"}
    MIGOK -->|"Không"| RB["Hoàn tác, giữ nguyên dữ liệu cũ"] --> ERR
    MIGOK -->|"Có"| SYNC
    MIG -->|"Không"| SYNC["Đồng bộ trạng thái:<br/>hộp locked đã qua unlock_at chuyển thành ready"]
    SYNC --> CLEAN["Dọn thư mục ảnh thừa<br/>không còn bản ghi hộp tương ứng"]
    CLEAN --> NOTI["Đối soát lịch thông báo<br/>chạy nền, không chặn giao diện"]
    SYNC --> SRC{"Ứng dụng được mở từ thông báo?"}
    SRC -->|"Có"| NAV["Sang luồng F7<br/>điều hướng tới hộp thời gian"]
    SRC -->|"Không"| OB{"Đã xem giới thiệu ban đầu?"}
    OB -->|"Chưa"| ONB["Luồng F13 Giới thiệu ban đầu"]
    OB -->|"Rồi"| HOME["Luồng F2 màn hình Chính"]
    NAV --> HIDE(["Ẩn màn hình chờ"])
    ONB --> HIDE
    HOME --> HIDE
```

### Đối soát lịch thông báo (chạy sau khi giao diện đã hiện)

```mermaid
flowchart TD
    A(["Bắt đầu đối soát"]) --> P{"Có quyền gửi thông báo?"}
    P -->|"Không"| Z(["Kết thúc, không đặt lịch<br/>dựa vào nhãn Sẵn sàng trong ứng dụng"])
    P -->|"Có"| L["Lấy danh sách thông báo đã đặt lịch từ hệ điều hành<br/>và danh sách hộp locked từ cơ sở dữ liệu"]
    L --> C1["Hộp locked chưa có thông báo hợp lệ:<br/>đặt lịch lại, cập nhật notification_id"]
    C1 --> C2["Thông báo trỏ tới hộp không còn locked<br/>hoặc không tồn tại: hủy"]
    C2 --> C3{"Số hộp locked vượt giới hạn của hệ điều hành?<br/>iOS tối đa 64 thông báo chờ"}
    C3 -->|"Có"| C4["Chỉ đặt lịch cho các hộp có unlock_at gần nhất,<br/>phần còn lại đặt ở lần đối soát sau"]
    C3 -->|"Không"| Z2(["Kết thúc"])
    C4 --> Z2
```

## 2. Mô tả các bước

1. Màn hình chờ giữ nguyên đến khi cơ sở dữ liệu sẵn sàng và đã xác định màn hình đích (mục tiêu PRD: khởi động dưới 2 giây).
2. Mở cơ sở dữ liệu, đọc phiên bản lược đồ. Nếu thấp hơn phiên bản của ứng dụng thì chạy lần lượt các bước nâng cấp, mỗi bước trong một giao dịch. Không bao giờ xóa dữ liệu người dùng khi nâng cấp (AC 1.4).
3. **Đồng bộ trạng thái:** mọi hộp `locked` có `unlock_at <= now` được cập nhật thành Sẵn sàng (`ready`). Trạng thái hiển thị luôn được tính lại bằng hàm thuần `getStatus(capsule, now)` (xem README, mục Quy ước chung).
4. **Dọn dẹp:** xóa các thư mục ảnh trong `documentDirectory/capsules/<id>/` không còn bản ghi tương ứng (phát sinh khi ứng dụng bị tắt đột ngột lúc đang lưu hoặc đang xóa). Bỏ qua các `id` của hộp đang được lưu ở F5 (E14). Chạy nền; nếu lỗi thì bỏ qua, thử lại ở lần khởi động sau.
5. **Đối soát lịch thông báo:** đảm bảo mỗi hộp `locked` có đúng một thông báo. Chạy sau khi giao diện đã hiện, không làm chậm khởi động.
6. **Điều hướng:** ưu tiên thông báo → kiểm tra cờ đã xem giới thiệu → màn hình Chính.
7. Mỗi khi ứng dụng trở lại tiền cảnh: lặp lại bước 3 để màn hình Chính cập nhật nhãn Sẵn sàng.

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Mở cơ sở dữ liệu thất bại (tệp hỏng, hết dung lượng khi tạo lần đầu) | Màn hình lỗi toàn trang với nút "Thử lại". Không tự xóa tệp cơ sở dữ liệu. |
| E2 | Nâng cấp lược đồ lỗi giữa chừng | Hoàn tác giao dịch, giữ phiên bản cũ, hiện màn hình lỗi. Lần mở sau thử lại. |
| E3 | Người dùng cài lại phiên bản ứng dụng cũ hơn (lược đồ mới hơn ứng dụng) | Không hạ cấp lược đồ; hiện màn hình lỗi yêu cầu cập nhật ứng dụng. |
| E4 | Ứng dụng bị tắt đột ngột khi đang lưu hộp (đã chép ảnh, chưa ghi cơ sở dữ liệu) | Thư mục ảnh thừa được dọn ở bước 4. Hộp không tồn tại, người dùng phải tạo lại. |
| E5 | Ứng dụng bị tắt đột ngột sau khi ghi cơ sở dữ liệu nhưng trước khi đặt lịch thông báo | Bước 5 phát hiện hộp `locked` thiếu `notification_id` và đặt lịch lại. |
| E6 | Thiết bị khởi động lại | Một số máy Android có thể mất lịch thông báo; bước 5 đặt lại ở lần mở ứng dụng kế tiếp. Trạng thái `ready` vẫn đúng vì tính theo `unlock_at`. |
| E7 | Giờ hệ thống bị chỉnh tiến lên | Hộp có `unlock_at` đã qua sẽ thành `ready` (chấp nhận rủi ro theo A6, mục 5.4 PRD). |
| E8 | Giờ hệ thống bị chỉnh lùi sau khi hộp đã `ready` | Giữ `ready` (không quay về `locked`) vì cơ sở dữ liệu đã ghi `ready`. |
| E9 | Đổi múi giờ | Không ảnh hưởng: `unlock_at` lưu dạng mili giây kể từ mốc Unix (UTC). Chỉ phần hiển thị ngày giờ đổi theo múi giờ mới. |
| E10 | Quyền gửi thông báo bị thu hồi trong Cài đặt của hệ điều hành | Bước 5 không đặt lịch. Hộp vẫn chuyển `ready` đúng giờ trong ứng dụng. |
| E11 | Số hộp `locked` vượt giới hạn thông báo chờ của hệ điều hành (iOS tối đa 64) | Chỉ đặt lịch cho các hộp gần nhất; mỗi lần mở ứng dụng đối soát lại. |
| E12 | Bộ nhớ thiết bị đầy khi khởi động | Đọc dữ liệu vẫn hoạt động; thao tác ghi (nâng cấp, đồng bộ) lỗi thì xử lý như E1/E2. |
| E13 | Mở ứng dụng khi bật chế độ máy bay | Hoạt động bình thường, ứng dụng chạy hoàn toàn ngoại tuyến (AC 1.3). |
| E14 | Bước dọn ảnh thừa (chạy nền) trùng lúc người dùng đang khóa hộp ở F5: thư mục ảnh vừa chép chưa có bản ghi | Lớp dữ liệu giữ trong bộ nhớ tập `id` hộp đang lưu; bước dọn bỏ qua các `id` này nên không xóa nhầm (`design/ERD.md` Q3). |

## 4. Giả định

- **GĐ1.1:** Yêu cầu "tác vụ nền kiểm tra và cập nhật trạng thái" (AC 6.5) được đáp ứng bằng thông báo cục bộ đã đặt lịch + đồng bộ trạng thái khi mở ứng dụng / trở lại tiền cảnh. Không dùng tác vụ nền định kỳ (hệ điều hành không đảm bảo thời điểm chạy).
- **GĐ1.2:** Cờ "đã xem giới thiệu" lưu trong SQLite (bảng cài đặt), chi tiết ở bước thiết kế ERD.
- **GĐ1.3:** PRD F1 ghi "SQLite/AsyncStorage"; CLAUDE.md đã chốt `expo-sqlite`. Luồng dùng SQLite cho toàn bộ dữ liệu.
