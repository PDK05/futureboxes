# Sơ đồ hoạt động (bước Thiết kế 2.1)

Thư mục này mô tả từng luồng người dùng của FutureBoxes bằng sơ đồ Mermaid. Nguồn yêu cầu: `PRD.md` (F1–F14). Mỗi luồng một tệp, gồm: mục đích, tính năng PRD liên quan, tác nhân, tiền điều kiện, hậu điều kiện, sơ đồ, mô tả các bước, trường hợp biên & lỗi, quyết định đã chốt & giả định.

## Mục lục

1. [Thuật ngữ](#thuật-ngữ)
2. [Quy ước chung](#quy-ước-chung)
3. [Danh sách luồng](#danh-sách-luồng)
4. [Ánh xạ tính năng → luồng](#ánh-xạ-tính-năng--luồng)
5. [Sơ đồ điều hướng tổng quan](#sơ-đồ-điều-hướng-tổng-quan)
6. [Quyết định đã chốt (2026-11-29)](#quyết-định-đã-chốt-2026-11-29)

## Thuật ngữ

| Thuật ngữ | Giải thích | Ví dụ trong FutureBoxes |
|-----------|-----------|--------------------------|
| Hộp thời gian | Một "hộp" chứa nội dung người dùng gửi cho chính mình trong tương lai. | Hộp Mục tiêu "Giảm 3 kg", hẹn mở sau 1 tháng. |
| Luồng | Chuỗi bước người dùng và hệ thống thực hiện để đạt một mục đích. | Luồng tạo hộp: chọn loại → nhập nội dung → xem trước → khóa. |
| Tác nhân | Người hoặc hệ thống tham gia vào luồng. | Người dùng, hệ điều hành (hiện thông báo), cơ sở dữ liệu. |
| Tiền điều kiện | Điều phải đúng **trước khi** luồng bắt đầu. | Muốn mở hộp thì hộp phải đang Sẵn sàng. |
| Hậu điều kiện | Điều phải đúng **sau khi** luồng kết thúc. | Khóa hộp xong thì hộp có trong cơ sở dữ liệu với trạng thái `locked`. |
| Trạng thái | Tình trạng hiện tại của một hộp, quyết định người dùng được làm gì với nó. | Hộp `locked` thì chỉ thấy đếm ngược; hộp `opened` thì xem lại và xóa được. |
| Trường hợp biên | Tình huống ít gặp hoặc nằm ở giới hạn, dễ gây lỗi nếu không tính trước. | Người dùng nhập đúng 2000 ký tự; chọn thời điểm mở chỉ cách hiện tại 1 phút. |
| Tiền cảnh / chạy nền / tắt hẳn | Ứng dụng đang hiển thị trên màn hình / đang ẩn nhưng còn chạy / đã bị đóng hoàn toàn. | Người dùng bấm nút Home của điện thoại → ứng dụng chạy nền; vuốt bỏ khỏi đa nhiệm → tắt hẳn. |
| Thông báo cục bộ | Thông báo do chính điện thoại tạo, không cần máy chủ hay mạng. | Đến 8:00 ngày 01/12, điện thoại tự hiện "Hộp Mục tiêu của bạn đã sẵn sàng để mở!". |
| Đặt lịch thông báo | Đăng ký trước với hệ điều hành một thông báo sẽ hiện vào thời điểm định sẵn. | Lúc khóa hộp, ứng dụng hẹn hệ điều hành hiện thông báo đúng `unlock_at`. |
| Quyền truy cập | Sự cho phép người dùng cấp cho ứng dụng dùng một tính năng của máy. | Quyền gửi thông báo; quyền truy cập thư viện ảnh. |
| Liên kết sâu (deep link) | Đường dẫn mở ứng dụng thẳng tới một màn hình cụ thể thay vì màn hình đầu. | Chạm thông báo → ứng dụng mở thẳng màn hình Mở hộp của đúng hộp đó. |
| Giao dịch (transaction) | Nhóm thao tác ghi dữ liệu hoặc thành công tất cả, hoặc không có thao tác nào được ghi. | Lưu hộp + 3 bản ghi ảnh: nếu ảnh thứ 3 lỗi thì cả hộp không được lưu, không bị "lưu một nửa". |
| Hoàn tác (rollback) | Hủy toàn bộ thay đổi của một giao dịch bị lỗi. | Ghi hộp lỗi giữa chừng → cơ sở dữ liệu trở về như trước khi bấm Khóa. |
| Nâng cấp lược đồ (migration) | Thay đổi cấu trúc cơ sở dữ liệu khi cập nhật ứng dụng mà vẫn giữ dữ liệu cũ. | Phiên bản 1.1 thêm cột mới; hộp tạo ở 1.0 vẫn còn nguyên sau khi cập nhật. |
| Đối soát | So sánh hai nguồn dữ liệu và sửa cho khớp. | So danh sách hộp `locked` với danh sách thông báo đã hẹn; hộp nào thiếu thông báo thì hẹn lại. |
| Dữ liệu thừa (mồ côi) | Tệp còn trên máy nhưng không còn bản ghi nào trỏ tới. | Ứng dụng bị tắt lúc đang lưu: ảnh đã chép nhưng hộp chưa được ghi → thư mục ảnh thừa. |
| Hàm thuần | Hàm chỉ tính toán từ dữ liệu đầu vào, không đọc/ghi gì bên ngoài, nên dễ kiểm thử. | `formatCountdown(unlock_at, now)` trả về "3 ngày 5 giờ 30 phút". |
| Trạng thái trống | Giao diện hiển thị khi chưa có dữ liệu. | Chưa có hộp nào → hình minh họa + nút "Tạo hộp thời gian đầu tiên". |
| Hoạt ảnh | Chuyển động trên giao diện để tạo cảm xúc hoặc phản hồi. | Hộp đóng nắp lại khi khóa; pháo giấy khi trả lời "Có". |
| Ngoại tuyến | Hoạt động không cần Internet. | Bật chế độ máy bay vẫn tạo và mở hộp bình thường. |
| Câu hỏi tự đánh giá | Câu hỏi người dùng tự đặt lúc tạo hộp, trả lời lúc mở (PRD gọi là "reflection"). | "Kết quả thi tốt chứ?" → lúc mở chọn Có/Không. |
| Ghi nhận mở hộp | Thời điểm ứng dụng chuyển hộp sang `opened` và lưu câu trả lời. | Người dùng chạm "Hoàn tất" sau khi chọn "Có". |

## Quy ước chung

- **Trạng thái hộp:** Đang khóa (`locked`) → Sẵn sàng (`ready`) khi `now >= unlock_at` → Đã mở (`opened`) khi được ghi nhận ở F9. Không có chiều ngược lại.
  ```
  getStatus(capsule, now):
    nếu opened_at có giá trị        → opened
    nếu status = ready              → ready   (giữ ready kể cả khi giờ hệ thống bị chỉnh lùi)
    nếu now >= unlock_at            → ready
    còn lại                         → locked
  ```
- **Thời gian:** mọi mốc (`created_at`, `unlock_at`, `opened_at`) lưu dạng mili giây kể từ mốc Unix (UTC). Hiển thị theo múi giờ thiết bị.
- **Quyền với từng trạng thái:**

  | Trạng thái | Xem nội dung | Sửa | Xóa | Nơi hiển thị |
  |-----------|--------------|-----|-----|--------------|
  | `locked` | Không (chỉ đếm ngược) | Không | Không | Màn hình Chính |
  | `ready` | Có (qua F8) | Không | Không | Màn hình Chính |
  | `opened` | Có | Không | Có | Lưu trữ |

- **4 loại hộp:** Cảm xúc (`emotion`) và Mục tiêu (`goal`) → trả lời Có/Không; Kỷ niệm (`memory`) → không có câu hỏi; Quyết định (`decision`) → chấm điểm 1–5.
- **Lưu ảnh:** tối đa 3 ảnh/hộp, chép vào `documentDirectory/capsules/<id>/`; cơ sở dữ liệu chỉ giữ đường dẫn tương đối.
- **Ngoại tuyến hoàn toàn:** không máy chủ, không tài khoản.
- **Ngôn ngữ:** v1 chỉ tiếng Việt (giao diện và nội dung thông báo).
- **Màn hình Chi tiết hộp đã mở** (đã chốt, GĐ11.3) luôn nằm trên danh sách Lưu trữ trong ngăn xếp điều hướng (Chính → Lưu trữ → Chi tiết), dù vào từ danh sách, từ F9 hay từ thông báo (F7). Nút quay lại từ Chi tiết về danh sách Lưu trữ, rồi về màn hình Chính.
- **Sơ đồ:** `flowchart TD` cho luồng thao tác, `sequenceDiagram` cho tương tác với hệ điều hành / cơ sở dữ liệu. Hình thoi = điểm quyết định; hình bo tròn = điểm bắt đầu/kết thúc.

## Danh sách luồng

| Tệp | Luồng | Tính năng PRD |
|-----|-------|---------------|
| [F1-app-launch.md](F1-app-launch.md) | Khởi động ứng dụng, khởi tạo và nâng cấp cơ sở dữ liệu, đồng bộ trạng thái, dọn dữ liệu thừa, đối soát thông báo | F1 (chính), F6, F7, F13 |
| [F13-onboarding.md](F13-onboarding.md) | Giới thiệu ban đầu ở lần mở đầu tiên | F13 |
| [F2-home.md](F2-home.md) | Màn hình Chính: lưới 6 hộp, chạm hộp đang khóa / sẵn sàng, trạng thái trống | F2 (chính), F5, F6, F14 |
| [F3-select-type.md](F3-select-type.md) | Chọn 1 trong 4 loại hộp | F3 |
| [F4-create-capsule.md](F4-create-capsule.md) | Nhập văn bản, ảnh, câu hỏi tự đánh giá, thời điểm mở; kiểm tra dữ liệu; xem trước | F4 |
| [F5-lock-capsule.md](F5-lock-capsule.md) | Xác nhận khóa, lưu ảnh + cơ sở dữ liệu, xin quyền và đặt lịch thông báo, hoạt ảnh đóng hộp | F5 (chính), F7, F4, F1 |
| [F6-capsule-timer.md](F6-capsule-timer.md) | Định dạng và cập nhật đếm ngược, chuyển `locked` → `ready` | F6 (chính), F2, F7 |
| [F7-notification-open.md](F7-notification-open.md) | Thông báo hiện ra ở mọi trạng thái ứng dụng; chạm thông báo mở đúng hộp | F7 (chính), F6, F8 |
| [F8-open-capsule.md](F8-open-capsule.md) | Hoạt ảnh mở hộp, xem nội dung và ảnh | F8 (chính), F5 |
| [F9-reflection-celebration.md](F9-reflection-celebration.md) | Trả lời câu hỏi tự đánh giá, ghi nhận `opened`, hiệu ứng chúc mừng / động viên / hoài niệm | F9, F10 |
| [F11-archive.md](F11-archive.md) | Danh sách Lưu trữ, chi tiết hộp đã mở, trạng thái trống | F11 (chính), F14, F12 |
| [F12-delete-capsule.md](F12-delete-capsule.md) | Xóa hộp đã mở kèm tệp ảnh | F12 (chính), F7, F5 |

## Ánh xạ tính năng → luồng

| Tính năng | Tên | Luồng chính | Luồng liên quan |
|-----------|-----|-------------|-----------------|
| F1 | Lưu trữ dữ liệu trên thiết bị | F1-app-launch | F5-lock-capsule (ghi), F12-delete-capsule (xóa) |
| F2 | Màn hình Chính | F2-home | F6-capsule-timer |
| F3 | Chọn loại hộp | F3-select-type | F4-create-capsule |
| F4 | Tạo hộp | F4-create-capsule | F5-lock-capsule (xác nhận, AC 4.8) |
| F5 | Khóa hộp | F5-lock-capsule | F2-home (AC 5.1–5.3), F8-open-capsule, F12-delete-capsule |
| F6 | Đếm ngược | F6-capsule-timer | F1-app-launch (đồng bộ), F2-home |
| F7 | Thông báo | F7-notification-open | F5-lock-capsule (xin quyền, đặt lịch), F1-app-launch (đối soát), F12-delete-capsule (AC 7.7) |
| F8 | Mở hộp | F8-open-capsule | F7-notification-open |
| F9 | Trả lời câu hỏi tự đánh giá | F9-reflection-celebration | F8-open-capsule |
| F10 | Hiệu ứng chúc mừng | F9-reflection-celebration | – |
| F11 | Lưu trữ / lịch sử | F11-archive | F9-reflection-celebration |
| F12 | Xóa hộp đã mở | F12-delete-capsule | F11-archive |
| F13 | Giới thiệu ban đầu | F13-onboarding | F1-app-launch |
| F14 | Trạng thái trống | F2-home (màn hình Chính), F11-archive (Lưu trữ) | F12-delete-capsule (xóa hộp cuối) |

## Sơ đồ điều hướng tổng quan

```mermaid
flowchart TD
    START(["Mở ứng dụng"]) --> F1["F1 Khởi động"]
    NOTI(["Chạm thông báo"]) --> F7["F7 Xử lý thông báo"]
    F1 -->|"Lần đầu"| F13["F13 Giới thiệu ban đầu"]
    F1 -->|"Đã xem giới thiệu"| F2["F2 Màn hình Chính"]
    F1 -->|"Mở từ thông báo"| F7
    F13 --> F2
    F2 -->|"Nút nổi + hoặc trạng thái trống"| F3["F3 Chọn loại"]
    F3 --> F4["F4 Nhập nội dung và xem trước"]
    F4 -->|"Khóa hộp"| F5["F5 Khóa và đặt lịch thông báo"]
    F5 --> F2
    F2 -.->|"Đếm ngược"| F6["F6 Đếm ngược"]
    F6 -.->|"Hết giờ: nhãn Sẵn sàng"| F2
    F2 -->|"Chạm hộp ready"| F8["F8 Mở hộp"]
    F7 -->|"Hộp ready"| F8
    F7 -->|"Hộp opened"| DET
    F7 -->|"Hộp locked hoặc không tồn tại"| F2
    F8 -->|"Cảm xúc, Mục tiêu, Quyết định"| F9["F9 Tự đánh giá và hiệu ứng F10"]
    F8 -->|"Kỷ niệm: hiệu ứng hoài niệm"| DET
    F9 -->|"Sau hiệu ứng"| DET["F11 Chi tiết hộp vừa mở"]
    F2 -->|"Nút Lưu trữ"| F11["F11 Danh sách Lưu trữ"]
    F11 -->|"Chạm một dòng"| DET
    DET -->|"Quay lại"| F11
    F11 -->|"Quay lại"| F2
    DET -->|"Xóa"| F12["F12 Xóa hộp"]
    F11 -->|"Vuốt để xóa"| F12
    F12 --> F11
    F11 -->|"Trạng thái trống: tạo hộp"| F3
```

Ghi chú: nhánh Kỷ niệm (F8 → Chi tiết) vẫn đi qua phần ghi nhận `opened` và hiệu ứng hoài niệm mô tả trong luồng F9.

## Quyết định đã chốt (2026-11-29)

Người dùng đã duyệt toàn bộ câu hỏi mở của bước 2.1 (dòng 1–13) và hai điểm phát sinh khi cập nhật (dòng 14–15). `PRD.md` đã được cập nhật tương ứng (phiên bản 1.1, mục "Lịch sử thay đổi").

| # | Mã | Vấn đề | Quyết định | Luồng / AC liên quan |
|---|----|--------|-----------|----------------------|
| 1 | GĐ5.2 | Một hay hai ngôn ngữ (PRD 5.3 cũ mâu thuẫn) | v1 **chỉ tiếng Việt**. Câu giao diện trong PRD đã chuyển sang tiếng Việt. | F5, F7; AC 7.4, PRD C6 |
| 2 | GĐ6.1 | Định dạng đếm ngược | Còn ≥ 1 ngày: `3 ngày 5 giờ 30 phút`. | F6; AC 6.1 |
| 3 | GĐ8.1 | Hộp chuyển `opened` lúc nào | Khi chạm "Hoàn tất" ở bước tự đánh giá (Kỷ niệm: khi chạm "Tiếp tục"); thoát giữa chừng thì vẫn `ready`. | F8, F9; AC 10.7 |
| 4 | GĐ8.2 | Kỷ niệm có hiệu ứng không | Không có câu hỏi tự đánh giá nhưng vẫn có hiệu ứng hoài niệm, rồi vào Chi tiết. | F8, F9; AC 8.6, 10.4 |
| 5 | GĐ2.1 | Chạm hộp `locked` | Hiện thông báo ngắn có ngày mở + đếm ngược, không mở chi tiết. | F2; AC 2.6, 5.1 |
| 6 | GĐ2.2 | Hơn 6 hộp đang chờ | Hiện dòng "và N hộp khác đang chờ", không có màn hình riêng. | F2; AC 2.1 |
| 7 | GĐ2.5 | Bố cục lưới | 2 cột x 3 hàng. | F2; AC 2.1 |
| 8 | GĐ4.1 | Lưu bản nháp | Không lưu. | F4; AC 4.9 |
| 9 | GĐ4.3 | Lưu ảnh | Nén: cạnh dài tối đa 2048 px, JPEG chất lượng 80%. | F4, F5; AC 4.2 |
| 10 | GĐ4.4 | Giới hạn dữ liệu nhập | Câu hỏi tự đánh giá ≤ 200 ký tự; thời điểm mở cách hiện tại ít nhất 1 phút, nhiều nhất 10 năm. | F4; AC 4.4, 4.5 |
| 11 | GĐ9.2 | Sửa câu trả lời trong Lưu trữ | Không cho sửa. | F9, F11; AC 11.7 |
| 12 | GĐ9.4 | Đích đến sau hiệu ứng | Mở thẳng màn hình **Chi tiết** của hộp vừa mở (không phải danh sách Lưu trữ). | F8, F9, F11; AC 8.6, 10.7 |
| 13 | GĐ13.1 | Màn hình Cài đặt | Không làm; AC 13.5 ghi "Ngoài phạm vi v1". | F13; AC 13.5 |
| 14 | GĐ6.3 | Đếm ngược khi còn dưới 1 ngày | Giữ AC 6.3: `H:MM:SS` chạy từng giây (vd. `5:30:45`, `0:00:45`). | F6; AC 6.3 |
| 15 | GĐ11.3 | Ngăn xếp điều hướng của màn hình Chi tiết | Luôn là Chính → Lưu trữ → Chi tiết, dù vào từ danh sách, từ F9 hay từ F7; quay lại từ Chi tiết về danh sách Lưu trữ, xóa từ Chi tiết cũng về danh sách. | F7, F9, F11, F12; AC 10.7 |
