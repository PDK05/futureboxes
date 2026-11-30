# Luồng: Tự đánh giá & hiệu ứng chúc mừng

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: người dùng vừa đọc xong nội dung hộp). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: hộp đã chuyển `opened` và người dùng đang xem màn hình Chi tiết của hộp đó). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: ứng dụng bị tắt giữa lúc đang phát pháo giấy). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Ghi nhận mở hộp*: lưu câu trả lời và chuyển hộp sang `opened` trong một giao dịch, ví dụ ngay khi chạm "Hoàn tất" sau khi chọn "Có".
> - *Giảm chuyển động*: cài đặt trợ năng của điện thoại cho người dễ chóng mặt; khi bật, ứng dụng thay hoạt ảnh lớn bằng hiệu ứng tĩnh.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Sau khi xem nội dung, người dùng trả lời câu hỏi tự đánh giá đã đặt lúc tạo hộp; ứng dụng lưu câu trả lời, chuyển hộp sang Đã mở (`opened`), phát hiệu ứng phù hợp với câu trả lời rồi mở màn hình Chi tiết của hộp vừa mở (trong Lưu trữ). Loại Kỷ niệm không có câu hỏi, chỉ có hiệu ứng hoài niệm. |
| **Tính năng PRD** | **F9** (chính), **F10** (hiệu ứng), F8 (AC 8.6: chuyển tiếp sau khi xem), F11 (hộp vào Lưu trữ) |
| **Tác nhân** | Người dùng |
| **Tiền điều kiện** | Người dùng đã xem nội dung hộp `ready` ở F8 và chạm "Tiếp tục". |
| **Hậu điều kiện** | Hộp có `status = opened`, `opened_at` = thời điểm ghi nhận, câu trả lời đã lưu (trừ Kỷ niệm) và không sửa được; hộp biến mất khỏi màn hình Chính, xuất hiện đầu danh sách Lưu trữ; người dùng đang ở màn hình Chi tiết của hộp này. |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Từ F8: chạm Tiếp tục"]) --> TY{"Loại hộp"}
    TY -->|"Kỷ niệm"| CM["Ghi nhận: status opened, opened_at<br/>không có câu trả lời"]
    TY -->|"Cảm xúc hoặc Mục tiêu"| YN["Hiện câu hỏi đã đặt<br/>hai nút Có và Không"]
    TY -->|"Quyết định"| RT["Hiện câu hỏi đã đặt<br/>thang điểm 1 đến 5"]
    YN --> SEL{"Đã chọn câu trả lời?"}
    RT --> SEL
    SEL -->|"Chưa"| DIS["Nút Hoàn tất bị vô hiệu"] --> SEL
    SEL -->|"Rồi, có thể đổi lựa chọn"| SUB["Chạm Hoàn tất"]
    SUB --> TX["Giao dịch: lưu câu trả lời,<br/>status opened, opened_at"]
    TX --> TXOK{"Ghi thành công?"}
    TXOK -->|"Không"| ERR["Thông báo: Không lưu được câu trả lời<br/>giữ lựa chọn, nút Thử lại"] --> SUB
    TXOK -->|"Có"| EFF{"Chọn hiệu ứng theo câu trả lời"}
    CM --> CMOK{"Ghi thành công?"}
    CMOK -->|"Không"| ERR2["Thông báo lỗi, nút Thử lại"] --> CM
    CMOK -->|"Có"| NOS["Hiệu ứng hoài niệm<br/>ánh sáng ấm, ảnh trôi nhẹ"]
    EFF -->|"Có, hoặc điểm 4 đến 5"| CEL["Hiệu ứng chúc mừng<br/>pháo giấy, lấp lánh"]
    EFF -->|"Điểm 3"| NEU["Hiệu ứng trung tính, nhẹ nhàng"]
    EFF -->|"Không, hoặc điểm 1 đến 2"| ENC["Hiệu ứng động viên<br/>kèm lời nhắn khích lệ"]
    CEL --> PLAY["Phát 2 đến 3 giây<br/>chạm bất kỳ đâu để bỏ qua"]
    NEU --> PLAY
    ENC --> PLAY
    NOS --> PLAY
    PLAY --> DET(["Mở màn hình Chi tiết của hộp vừa mở F11<br/>ngăn xếp: Chính, Lưu trữ, Chi tiết"])
```

## 2. Mô tả các bước

1. **Hiện câu hỏi** (AC 9.1): đúng nguyên văn câu hỏi người dùng đã nhập lúc tạo hộp.
2. **Kiểu trả lời** (AC 9.2, 9.3): Cảm xúc / Mục tiêu → hai nút lớn "Có" và "Không"; Quyết định → 5 mức (sao hoặc số 1–5). Người dùng có thể đổi lựa chọn trước khi chạm "Hoàn tất".
3. **Bắt buộc trả lời** (AC 9.4): nút "Hoàn tất" bị vô hiệu cho tới khi đã chọn.
4. **Ghi nhận** (AC 9.5, 10.7): trong **một** giao dịch lưu câu trả lời + `status = opened` + `opened_at`. Ghi nhận xảy ra **trước** hiệu ứng, để việc bỏ qua hoặc tắt ứng dụng giữa hiệu ứng không làm mất dữ liệu (GĐ8.1). Với Kỷ niệm, ghi nhận (không có câu trả lời) diễn ra ngay khi chạm "Tiếp tục" ở F8.
5. **Chọn hiệu ứng** (AC 9.6, 10.1–10.4):

   | Câu trả lời | Hiệu ứng | Ví dụ lời nhắn |
   |-------------|----------|----------------|
   | Có / điểm 4–5 | Chúc mừng: pháo giấy, lấp lánh | "Tuyệt vời! Bạn đã làm được." |
   | Điểm 3 | Trung tính | "Mọi trải nghiệm đều đáng giá." |
   | Không / điểm 1–2 | Động viên, nhẹ nhàng | "Không sao cả, bạn đã dũng cảm nhìn lại." |
   | Kỷ niệm (không có câu hỏi) | Hoài niệm, tông ấm | "Một kỷ niệm từ [ngày tạo]." |

6. **Thời lượng** (AC 10.5, 10.6): 2–3 giây; chạm bất kỳ đâu để bỏ qua.
7. **Kết thúc** (AC 10.7): hiệu ứng xong hoặc bị bỏ qua → mở thẳng màn hình **Chi tiết** của hộp vừa mở (dùng chung màn hình Chi tiết của F11, có câu hỏi và câu trả lời vừa chọn, không có thao tác sửa câu trả lời). Ngăn xếp điều hướng được thay thành Chính → Lưu trữ → Chi tiết: quay lại từ Chi tiết về danh sách Lưu trữ (hộp vừa mở ở đầu), quay lại lần nữa về màn hình Chính; không bao giờ quay về màn hình nội dung hay tự đánh giá. Màn hình Chính được làm mới (hộp không còn ở đó).

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Người dùng chưa chọn câu trả lời mà chạm "Hoàn tất" | Nút bị vô hiệu, không có phản hồi. |
| E2 | Người dùng chọn "Có" rồi đổi sang "Không" trước khi chạm "Hoàn tất" | Chỉ lựa chọn cuối cùng được lưu. |
| E3 | Người dùng chạm quay lại ở màn hình tự đánh giá | Về màn hình nội dung (F8); hộp vẫn `ready`, chưa có gì được lưu. |
| E4 | Ứng dụng bị tắt đột ngột khi đang ở màn hình tự đánh giá, chưa chạm "Hoàn tất" | Hộp vẫn `ready`; lần sau mở lại từ F8. |
| E5 | Ứng dụng bị tắt đột ngột giữa hiệu ứng (sau khi đã ghi nhận) | Hộp đã `opened` và nằm trong Lưu trữ; lần mở sau không phát lại hiệu ứng. |
| E6 | Ghi cơ sở dữ liệu lỗi khi chạm "Hoàn tất" (ví dụ bộ nhớ đầy) | Giữ lựa chọn trên màn hình, hiện lỗi và nút "Thử lại"; không phát hiệu ứng. |
| E7 | Chạm "Hoàn tất" hai lần thật nhanh | Chỉ ghi một lần; nút bị vô hiệu ngay sau lần chạm đầu. |
| E8 | Người dùng chạm vào màn hình ngay khi hiệu ứng vừa bắt đầu | Bỏ qua hiệu ứng, mở màn hình Chi tiết ngay. |
| E9 | Bật "Giảm chuyển động" trong cài đặt trợ năng | Thay pháo giấy bằng biểu tượng tĩnh + lời nhắn, hiện khoảng 1,5 giây, vẫn chạm để bỏ qua. |
| E10 | Câu hỏi tự đánh giá bị rỗng do dữ liệu cũ hoặc hỏng (Cảm xúc/Mục tiêu/Quyết định) | Hiện câu hỏi mặc định theo loại (ví dụ "Kết quả có như bạn mong đợi không?") để người dùng vẫn trả lời được. *Không xảy ra ở lược đồ v1* (CSDL bắt buộc có câu hỏi với các loại này, `design/ERD.md` Q2); giữ giao diện dự phòng phòng dữ liệu hỏng. |
| E11 | Đang xem hiệu ứng thì có thông báo của hộp khác đến | Hiện biểu ngữ thông báo; nếu người dùng chạm vào, điều hướng theo F7 (hộp hiện tại đã được ghi nhận nên không mất gì). |
| E12 | Ứng dụng bị tắt giữa hiệu ứng rồi mở lại | Vào màn hình Chính như bình thường (không tự mở lại Chi tiết); hộp đã nằm trong Lưu trữ. |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ8.1 (thay cho GĐ9.1 cũ):** Hộp chuyển `opened` ngay khi chạm "Hoàn tất" (Kỷ niệm: khi chạm "Tiếp tục" ở F8), **trước** hiệu ứng; thoát trước thời điểm đó thì hộp vẫn `ready`. AC 10.7 trong PRD đã sửa cho khớp.
- **GĐ8.2:** Kỷ niệm không có câu hỏi nhưng vẫn có hiệu ứng hoài niệm, rồi vào Chi tiết.
- **GĐ9.2:** Không cho sửa câu trả lời trong Lưu trữ (AC 9.5, 11.7).
- **GĐ9.4:** Sau hiệu ứng mở thẳng màn hình **Chi tiết** của hộp vừa mở, không phải danh sách Lưu trữ (AC 8.6, 10.7).
- **GĐ11.3:** Sau F9, ngăn xếp điều hướng là Chính → Lưu trữ → Chi tiết, nên nút quay lại từ Chi tiết về danh sách Lưu trữ (xem F11).

### Giả định khác

- **GĐ9.3:** Nút xác nhận tên là "Hoàn tất" (PRD cũ gọi là "Continue"; AC 9.4 đã đổi theo), để rõ đây là bước cuối.