# Luồng: Đếm ngược & chuyển sang Sẵn sàng

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: có ít nhất một hộp đang khóa). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: hộp đã chuyển sang Sẵn sàng khi đến giờ). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: còn đúng 24 giờ, hoặc người dùng chỉnh giờ điện thoại lùi lại). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Hàm thuần*: hàm chỉ tính từ dữ liệu đầu vào, không đọc/ghi gì bên ngoài nên dễ kiểm thử, ví dụ `formatCountdown(unlock_at, now)` trả về "3 ngày 5 giờ 30 phút".
> - *Tiền cảnh / chạy nền / tắt hẳn*: ứng dụng đang hiện trên màn hình / bị ẩn nhưng còn chạy (bấm nút Home) / đã bị đóng hoàn toàn (vuốt bỏ khỏi đa nhiệm).

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Quy định cách tính và hiển thị đếm ngược, tần suất cập nhật, và cách hộp chuyển từ Đang khóa (`locked`) sang Sẵn sàng (`ready`) khi ứng dụng ở tiền cảnh, chạy nền hoặc đã tắt hẳn. |
| **Tính năng PRD** | **F6** (chính), F2 (thẻ hộp trên màn hình Chính), F7 (AC 6.5: thông báo khi ứng dụng chạy nền) |
| **Tác nhân** | Ứng dụng, đồng hồ hệ thống, dịch vụ thông báo của hệ điều hành |
| **Tiền điều kiện** | Có hộp `locked` (đã qua F5). |
| **Hậu điều kiện** | Khi `now >= unlock_at`: thẻ hiện nhãn "Sẵn sàng mở", cơ sở dữ liệu có `status = ready`, thông báo (nếu có quyền) đã hiện. |

## 1. Sơ đồ

### Tính chuỗi hiển thị (hàm thuần, kiểm thử không cần giao diện)

```mermaid
flowchart TD
    A(["formatCountdown với unlock_at và now"]) --> R["Thời gian còn lại bằng unlock_at trừ now"]
    R --> Z{"Còn lại nhỏ hơn hoặc bằng 0?"}
    Z -->|"Có"| RD(["Trạng thái ready<br/>hiện nhãn Sẵn sàng mở"])
    Z -->|"Không"| D{"Còn lại từ 1 ngày trở lên?"}
    D -->|"Có"| DF(["Định dạng X ngày Y giờ Z phút<br/>vd 3 ngày 5 giờ 30 phút, cập nhật mỗi phút"])
    D -->|"Không"| HF(["Định dạng giờ:phút:giây<br/>vd 5:30:45, cập nhật mỗi giây"])
```

### Vòng đời cập nhật

```mermaid
flowchart TD
    S(["Màn hình Chính hiển thị hộp locked"]) --> FG{"Ứng dụng đang ở trạng thái nào?"}
    FG -->|"Tiền cảnh"| TICK["Một đồng hồ chung cho cả màn hình:<br/>nhịp mỗi giây nếu có thẻ còn dưới 1 ngày,<br/>ngược lại nhịp vào đầu mỗi phút"]
    TICK --> CHK{"Có hộp vừa hết đếm ngược?"}
    CHK -->|"Không"| TICK
    CHK -->|"Có"| UPD["Ghi trạng thái ready vào cơ sở dữ liệu,<br/>thẻ đổi sang nhãn Sẵn sàng"]
    UPD --> FGN{"Có quyền gửi thông báo?"}
    FGN -->|"Có"| BAN["Hiện biểu ngữ thông báo ngay trong ứng dụng"] --> TICK
    FGN -->|"Không"| TICK
    FG -->|"Chạy nền hoặc đã tắt hẳn"| OS["Đồng hồ dừng.<br/>Hệ điều hành tự hiện thông báo tại unlock_at"]
    OS --> BACK{"Người dùng quay lại ứng dụng"}
    BACK -->|"Mở ứng dụng hoặc trở lại tiền cảnh"| SYNC["Đồng bộ trạng thái như F1 bước 3"] --> TICK
    BACK -->|"Chạm vào thông báo"| F7(["Luồng F7"])
```

## 2. Mô tả các bước

1. **Định dạng** (AC 6.1, 6.3): còn ≥ 1 ngày → `X ngày Y giờ Z phút` (làm tròn xuống, luôn đủ 3 đơn vị kể cả khi bằng 0); còn < 1 ngày → `H:MM:SS` (giờ không thêm số 0 ở đầu, phút và giây luôn 2 chữ số).

   | Mức | Thời gian còn lại | `formatCountdown` trả về | Nhịp cập nhật |
   |-----|-------------------|--------------------------|---------------|
   | Còn ngày | 3 ngày 5 giờ 30 phút 20 giây | `3 ngày 5 giờ 30 phút` | Mỗi phút |
   | Còn ngày (đúng biên) | 24 giờ 0 phút 0 giây | `1 ngày 0 giờ 0 phút` | Mỗi phút |
   | Chỉ còn giờ | 5 giờ 30 phút 45 giây | `5:30:45` | Mỗi giây |
   | Chỉ còn phút | 30 phút 15 giây | `0:30:15` | Mỗi giây |
   | Dưới 1 phút | 45 giây | `0:00:45` | Mỗi giây |
   | Hết giờ | ≤ 0 | Không trả chuỗi đếm ngược; thẻ hiện nhãn "Sẵn sàng mở" | – |
2. **Tần suất** (AC 6.2): mỗi phút khi còn ≥ 1 ngày; mỗi giây khi còn < 1 ngày. Dùng **một** đồng hồ chung cho toàn màn hình, không tạo 6 bộ đếm riêng.
3. **Chuyển Sẵn sàng** (AC 6.4): khi thời gian còn lại ≤ 0, thẻ đổi sang nhãn Sẵn sàng và ghi `status = ready` vào cơ sở dữ liệu.
4. **Chạy nền / đã tắt hẳn** (AC 6.5): ứng dụng không chạy mã nền; thông báo đã đặt lịch ở F5 do hệ điều hành hiện. Khi người dùng quay lại, trạng thái được đồng bộ từ `unlock_at`.
5. **Nguồn sự thật:** trạng thái hiển thị luôn là `getStatus(capsule, now)`; cột `status` trong cơ sở dữ liệu được đồng bộ cho khớp (phục vụ truy vấn và AC 5.5).

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Còn đúng 1 ngày (24:00:00) | Thuộc nhánh ≥ 1 ngày: hiện `1 ngày 0 giờ 0 phút`; sau đó chuyển sang `23:59:59`. |
| E2 | Còn dưới 1 phút | Hiện `0:00:45`, cập nhật mỗi giây. |
| E3 | Còn nhiều ngày và phần lẻ dưới 1 phút (vd. 2 ngày 3 giờ 0 phút 40 giây) | Hiện `2 ngày 3 giờ 0 phút`. Không bao giờ hiện số âm. |
| E4 | Ứng dụng chạy nền lâu rồi quay lại | Tính lại ngay khi trở lại tiền cảnh, không chờ nhịp kế tiếp. |
| E5 | Giờ hệ thống bị chỉnh tiến lên | Hộp có thể thành `ready` sớm (chấp nhận theo A6 / PRD 5.4). Thông báo đã đặt lịch có thể đến vào lúc khác tùy hệ điều hành; F1 đối soát lại. |
| E6 | Giờ hệ thống bị chỉnh lùi | Hộp đang `locked` hiện đếm ngược dài hơn. Hộp đã `ready` giữ nguyên `ready`. |
| E7 | Đổi múi giờ / giờ mùa hè | Đếm ngược không đổi (tính theo thời điểm tuyệt đối). |
| E8 | Bộ đếm của JavaScript chạy chậm hoặc bị tạm dừng (máy yếu, chế độ tiết kiệm pin) | Mỗi nhịp tính lại từ `Date.now()`, không cộng dồn, nên không bị lệch. |
| E9 | Ghi `status = ready` vào cơ sở dữ liệu lỗi | Giao diện vẫn hiện Sẵn sàng (tính từ `unlock_at`); thử ghi lại ở lần đồng bộ sau. |
| E10 | Thông báo không đến (không có quyền, hệ điều hành chặn, chế độ Không làm phiền) | Nhãn Sẵn sàng trên màn hình Chính là chỉ báo chính (biện pháp giảm rủi ro, PRD 5.4). |
| E11 | Nhiều hộp hết đếm ngược cùng lúc | Cập nhật tất cả trong một lượt; mỗi hộp có thông báo riêng. |
| E12 | Còn rất nhiều ngày (gần 10 năm) | Hiện số ngày đầy đủ, vd. `3650 ngày 0 giờ 0 phút`; không đổi sang năm/tháng. Thẻ trên lưới 2 cột cần đủ chỗ cho chuỗi dài nhất (bước 2.2 lưu ý). |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ6.1:** Còn ≥ 1 ngày hiển thị dạng `3 ngày 5 giờ 30 phút` (AC 6.1). Ví dụ các mức xem bảng ở mục 2.
- **GĐ6.3:** Giữ AC 6.3: còn < 1 ngày hiển thị `H:MM:SS`, chạy từng giây (vd. `5:30:45`, `0:30:15`, `0:00:45`).

### Giả định khác

- **GĐ6.2:** Không dùng tác vụ nền định kỳ; AC 6.5 được đáp ứng bằng thông báo cục bộ (xem F1, GĐ1.1).
