# Luồng: Màn hình Chính

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: cơ sở dữ liệu đã sẵn sàng). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: người dùng thấy 6 hộp gần giờ mở nhất). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: có đúng 7 hộp, hộp thứ 7 không hiện trên lưới). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Trạng thái hộp*: Đang khóa (`locked`) chưa đến giờ, Sẵn sàng (`ready`) đã đến giờ nhưng chưa mở, Đã mở (`opened`), ví dụ hộp hẹn mở 01/12 thì trước ngày đó là `locked`.
> - *Trạng thái trống*: giao diện khi chưa có dữ liệu, ví dụ chưa có hộp nào thì hiện hình minh họa và nút tạo hộp.
> - *Nhãn Sẵn sàng*: dấu hiệu trên thẻ cho biết hộp đã mở được, thay cho đếm ngược.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Hiển thị tối đa 6 hộp thời gian chưa mở có hạn mở gần nhất; cho phép mở hộp Sẵn sàng, báo chưa đến giờ khi chạm hộp Đang khóa, vào luồng tạo hộp mới và vào màn hình Lưu trữ. |
| **Tính năng PRD** | **F2** (chính), F6 (hiển thị đếm ngược / nhãn Sẵn sàng), F5 (AC 5.1–5.3: hộp đang khóa không xem, sửa, xóa được), F14 (trạng thái trống của màn hình Chính) |
| **Tác nhân** | Người dùng |
| **Tiền điều kiện** | Cơ sở dữ liệu sẵn sàng (luồng F1), đã qua giới thiệu ban đầu (luồng F13). |
| **Hậu điều kiện** | Người dùng ở màn hình Chính, hoặc đã chuyển sang luồng tạo hộp (F3), mở hộp (F8), Lưu trữ (F11). |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Vào màn hình Chính"]) --> Q["Truy vấn hộp chưa mở: locked hoặc ready<br/>sắp xếp unlock_at tăng dần, lấy 6<br/>và đếm tổng số"]
    Q --> QOK{"Truy vấn thành công?"}
    QOK -->|"Không"| ERR["Trạng thái lỗi: Không tải được hộp thời gian<br/>nút Thử lại"]
    ERR -->|"Thử lại"| Q
    QOK -->|"Có"| EMP{"Có hộp nào?"}
    EMP -->|"Không"| EST["Trạng thái trống F14:<br/>hình minh họa + Tạo hộp thời gian đầu tiên"]
    EST -->|"Chạm nút kêu gọi"| CREATE(["Luồng F3 Chọn loại hộp"])
    EMP -->|"Có"| GRID["Lưới 2 cột x 3 hàng:<br/>biểu tượng loại + đếm ngược hoặc nhãn Sẵn sàng<br/>một đồng hồ chung cập nhật các thẻ"]
    GRID --> MORE{"Tổng số lớn hơn 6?"}
    MORE -->|"Có"| HINT["Hiện dòng: và N hộp khác đang chờ<br/>chỉ là chữ, không chạm được"]
    MORE -->|"Không"| WAIT
    HINT --> WAIT{"Người dùng thao tác"}
    WAIT -->|"Chạm nút nổi +"| CREATE
    WAIT -->|"Chạm Lưu trữ"| ARC(["Luồng F11 Lưu trữ"])
    WAIT -->|"Chạm thẻ"| ST{"getStatus của hộp tại lúc chạm"}
    ST -->|"ready"| OPEN(["Luồng F8 Mở hộp"])
    ST -->|"locked"| LMSG["Thông báo ngắn: Hộp này sẽ mở vào ngày giờ X<br/>kèm đếm ngược<br/>không mở chi tiết, không hiện nội dung"]
    LMSG --> WAIT
    WAIT -->|"Nhấn giữ thẻ"| NOOP["Không có menu sửa hoặc xóa"] --> WAIT
    GRID -->|"Đếm ngược về 0"| RDY["Thẻ đổi sang nhãn Sẵn sàng<br/>ghi trạng thái ready vào cơ sở dữ liệu"] --> WAIT
```

## 2. Mô tả các bước

1. **Truy vấn:** lấy các hộp ở trạng thái `locked` hoặc `ready` (không lấy Đã mở - `opened`), sắp xếp `unlock_at` tăng dần, giới hạn 6, hiển thị trên lưới 2 cột x 3 hàng (AC 2.1–2.3). Nếu tổng số lớn hơn 6: hiện dòng "và N hộp khác đang chờ" dưới lưới (N = tổng số − 6); không có màn hình xem tất cả. Hộp `ready` luôn đứng đầu vì `unlock_at` đã qua.
2. **Thẻ hộp** gồm: biểu tượng và màu theo loại, đếm ngược (định dạng theo luồng F6) hoặc nhãn "Sẵn sàng mở" (AC 2.4). Không hiện văn bản hay ảnh của hộp.
3. **Chạm thẻ `ready`** → luồng F8 (AC 2.5). Trạng thái được tính lại tại thời điểm chạm, không dựa vào giá trị đã hiển thị trước đó.
4. **Chạm thẻ `locked`** → hiện thông báo ngắn "Hộp này sẽ mở vào [ngày giờ]" kèm đếm ngược (AC 2.6, AC 5.1). Không mở màn hình chi tiết, không hiện nội dung, không có nút sửa/xóa (AC 5.2, 5.3). Hình thức hiển thị cụ thể do bước 2.2 (mô tả màn hình) quyết định.
5. **Nút nổi (+)** → luồng F3 (AC 2.7). **Nút Lưu trữ** ở thanh tiêu đề → luồng F11 (AC 2.8).
6. Màn hình Chính được làm mới khi: quay lại từ màn hình khác, ứng dụng trở lại tiền cảnh, sau khi khóa hộp mới (F5), sau khi mở xong một hộp (F9).
7. **Trạng thái trống** (AC 14.1, 14.3, 14.4): hình minh họa, dòng "Tạo hộp thời gian đầu tiên" và nút dẫn tới luồng F3. Trạng thái trống hiện khi không có hộp `locked`/`ready`, kể cả khi Lưu trữ đã có hộp (vẫn giữ nút vào Lưu trữ).

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Có hơn 6 hộp chưa mở (vd. 10 hộp) | Chỉ hiện 6 hộp gần nhất + dòng "và 4 hộp khác đang chờ". Hộp thứ 7 trở đi hiện dần khi các hộp trước được mở. Có đúng 6 hộp thì không hiện dòng này. |
| E2 | Hộp chuyển `locked` → `ready` khi đang ở màn hình Chính | Thẻ tự đổi sang nhãn Sẵn sàng ở nhịp đồng hồ kế tiếp, không cần tải lại. |
| E3 | Chạm thẻ đúng giây đếm ngược về 0 | Tính `getStatus` lúc chạm: đã đến giờ thì mở (F8), chưa thì hiện thông báo chưa đến giờ. |
| E4 | Nhiều hộp có cùng `unlock_at` | Sắp xếp phụ theo `created_at` tăng dần để thứ tự ổn định. |
| E5 | Đổi giờ hệ thống / múi giờ khi đang mở màn hình | Khi ứng dụng trở lại tiền cảnh thì đồng bộ lại (F1 bước 7), đếm ngược tính lại theo giờ mới. |
| E6 | Lỗi truy vấn cơ sở dữ liệu | Hiện trạng thái lỗi với nút Thử lại; nút nổi (+) vẫn hoạt động. |
| E7 | Chạm nhanh nhiều lần vào thẻ hoặc nút nổi | Chỉ điều hướng một lần. |
| E8 | Người dùng từ chối quyền gửi thông báo | Nhãn Sẵn sàng trên màn hình Chính là chỉ báo chính (biện pháp giảm rủi ro, PRD 5.4). |
| E9 | Đang tải lần đầu | Hiện 6 ô khung chờ; không hiện trạng thái trống cho tới khi truy vấn xong. |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ2.1:** Chạm hộp đang khóa hiện thông báo ngắn có ngày mở + đếm ngược, không mở màn hình chi tiết (AC 2.6 và AC 5.1 đã thống nhất trong PRD).
- **GĐ2.2:** Hơn 6 hộp đang chờ thì chỉ hiện dòng "và N hộp khác đang chờ"; không có màn hình "Tất cả hộp đang chờ" (AC 2.1).
- **GĐ2.4:** Chữ trên giao diện chỉ bằng tiếng Việt (theo GĐ5.2), ví dụ "Tạo hộp thời gian đầu tiên", "Sẵn sàng mở".
- **GĐ2.5:** Lưới 2 cột x 3 hàng (AC 2.1).

### Giả định khác

- **GĐ2.3:** Nhấn giữ thẻ không có menu (không có thao tác hợp lệ nào với hộp chưa mở).
