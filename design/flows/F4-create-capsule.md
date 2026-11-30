# Luồng: Tạo hộp thời gian (nhập nội dung & xem trước)

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: đã chọn loại hộp). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: dữ liệu hợp lệ và người dùng đang ở màn hình Xem trước). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: nhập đúng 2000 ký tự, hoặc chọn thời điểm mở chỉ cách hiện tại 1 phút). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Kiểm tra dữ liệu (validation)*: đối chiếu dữ liệu nhập với quy tắc trước khi cho đi tiếp, ví dụ văn bản rỗng thì không sang được Xem trước.
> - *Quyền truy cập thư viện ảnh*: sự cho phép người dùng cấp để ứng dụng đọc ảnh trong máy, ví dụ chọn "Không cho phép" thì không thêm ảnh được.
> - *Đường dẫn tạm*: vị trí ảnh do bộ chọn ảnh trả về, có thể bị hệ điều hành xóa, nên đến bước khóa mới chép ảnh vào thư mục của ứng dụng.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Người dùng nhập nội dung văn bản, chọn tối đa 3 ảnh, nhập câu hỏi tự đánh giá (trừ loại Kỷ niệm), chọn thời điểm mở, rồi xem trước trước khi khóa. |
| **Tính năng PRD** | **F4** |
| **Tác nhân** | Người dùng, hệ điều hành (bộ chọn ảnh, bộ chọn ngày giờ) |
| **Tiền điều kiện** | Đã chọn loại hộp ở F3. |
| **Hậu điều kiện** | Dữ liệu biểu mẫu hợp lệ, người dùng ở màn hình Xem trước và chạm "Khóa hộp" → chuyển sang luồng F5. Hoặc người dùng hủy, không có gì được lưu. |

## 1. Sơ đồ tổng

```mermaid
flowchart TD
    S(["Từ F3 với loại đã chọn"]) --> FORM["Biểu mẫu tạo hộp<br/>Văn bản, Ảnh, Câu hỏi tự đánh giá nếu không phải Kỷ niệm,<br/>Thời điểm mở"]
    FORM --> ACT{"Người dùng thao tác"}
    ACT -->|"Nhập văn bản"| TXT["Xem sơ đồ Nhập văn bản"] --> ACT
    ACT -->|"Thêm hoặc xóa ảnh"| IMG["Xem sơ đồ Chọn ảnh"] --> ACT
    ACT -->|"Nhập câu hỏi tự đánh giá"| RQ["Cập nhật câu hỏi, bộ đếm X trên 200<br/>chặn khi gõ, cắt bớt khi dán"] --> ACT
    ACT -->|"Chọn thời điểm mở"| DT["Xem sơ đồ Chọn thời điểm mở"] --> ACT
    ACT -->|"Chạm Xem trước"| V{"Kiểm tra toàn bộ biểu mẫu"}
    V -->|"Có lỗi"| VE["Hiện lỗi tại từng trường,<br/>cuộn tới trường lỗi đầu tiên"] --> ACT
    V -->|"Hợp lệ"| PRE["Màn hình Xem trước:<br/>loại, văn bản, ảnh, câu hỏi, ngày giờ mở"]
    PRE --> PACT{"Người dùng thao tác"}
    PACT -->|"Sửa"| FORM
    PACT -->|"Khóa hộp"| LOCK(["Luồng F5 Khóa hộp"])
    ACT -->|"Quay lại hoặc Đóng"| DIRTY{"Biểu mẫu đã có dữ liệu?"}
    DIRTY -->|"Không"| BACK(["Về F3 hoặc màn hình Chính"])
    DIRTY -->|"Có"| DISC{"Hộp thoại: Bỏ hộp đang soạn?"}
    DISC -->|"Ở lại"| ACT
    DISC -->|"Bỏ"| BACK
```

### Nhập văn bản

```mermaid
flowchart TD
    A(["Người dùng gõ hoặc dán văn bản"]) --> L{"Độ dài sau khi nhập vượt 2000 ký tự?"}
    L -->|"Không"| C["Cập nhật bộ đếm X trên 2000"]
    L -->|"Có, do dán"| T["Cắt còn 2000 ký tự,<br/>cảnh báo đã cắt bớt"] --> C
    L -->|"Có, do gõ"| B["Chặn ký tự mới, bộ đếm đổi màu cảnh báo"] --> C
    C --> E{"Văn bản rỗng sau khi bỏ khoảng trắng hai đầu?"}
    E -->|"Có"| ER["Đánh dấu trường bắt buộc,<br/>hiện lỗi khi kiểm tra"]
    E -->|"Không"| OK(["Trường hợp lệ"])
```

### Chọn ảnh

```mermaid
flowchart TD
    A(["Chạm Thêm ảnh"]) --> N{"Đã có 3 ảnh?"}
    N -->|"Có"| BL["Nút Thêm ảnh bị vô hiệu,<br/>thông báo tối đa 3 ảnh"]
    N -->|"Chưa"| PERM{"Hệ điều hành yêu cầu quyền truy cập thư viện ảnh?"}
    PERM -->|"Không cần"| PICK
    PERM -->|"Cần"| ASK{"Trạng thái quyền"}
    ASK -->|"Đã cấp hoặc cấp một phần"| PICK
    ASK -->|"Chưa hỏi"| REQ["Xin quyền"] --> ASK2{"Người dùng cho phép?"}
    ASK2 -->|"Có"| PICK
    ASK2 -->|"Không"| DEN
    ASK -->|"Đã từ chối"| DEN["Thông báo cần quyền truy cập ảnh,<br/>nút Mở Cài đặt, biểu mẫu vẫn dùng được"]
    PICK["Mở bộ chọn ảnh,<br/>giới hạn số ảnh bằng 3 trừ số ảnh hiện có"] --> RES{"Kết quả"}
    RES -->|"Hủy"| END1(["Không thay đổi"])
    RES -->|"Chọn ảnh"| CHK{"Mọi ảnh đều đọc được và hợp lệ?"}
    CHK -->|"Có"| ADD["Thêm ảnh thu nhỏ vào danh sách"]
    CHK -->|"Một số ảnh lỗi"| PART["Thêm các ảnh hợp lệ,<br/>báo ảnh nào không thêm được"]
    ADD --> X(["Chạm dấu X trên ảnh thu nhỏ để bỏ ảnh"])
    PART --> X
```

### Chọn thời điểm mở

```mermaid
flowchart TD
    A(["Chạm Thời điểm mở"]) --> OPT{"Chọn cách"}
    OPT -->|"Chọn nhanh: 1 tuần, 1 tháng, 1 năm"| P["unlock_at bằng thời điểm hiện tại<br/>cộng khoảng đã chọn theo lịch, làm tròn phút"]
    OPT -->|"Tùy chỉnh"| DP["Chọn ngày rồi chọn giờ"]
    DP --> CK{"unlock_at muộn hơn hiện tại ít nhất 1 phút?"}
    P --> CK
    CK -->|"Không"| ERR["Lỗi: Thời điểm mở phải sau hiện tại ít nhất 1 phút"]
    CK -->|"Có"| MAX{"unlock_at không muộn hơn hiện tại cộng 10 năm?"}
    MAX -->|"Không"| ERR2["Lỗi: Chọn thời điểm trong vòng 10 năm"]
    MAX -->|"Có"| SHOW(["Hiện ngày giờ đã chọn và<br/>dòng: mở sau X ngày"])
```

## 2. Mô tả các bước

1. **Văn bản** (AC 4.1): bắt buộc; bỏ khoảng trắng hai đầu trước khi kiểm tra rỗng; tối đa 2000 ký tự (tính theo ký tự hiển thị, một biểu tượng cảm xúc tính là 1). Có bộ đếm ký tự.
2. **Ảnh** (AC 4.2, 4.3): không bắt buộc, tối đa 3, chỉ lấy từ thư viện ảnh (v1 không chụp ảnh trực tiếp). Ở bước này chỉ giữ đường dẫn tạm, chưa chép vào thư mục ứng dụng; việc nén (cạnh dài tối đa 2048 px, JPEG chất lượng 80%) và lưu làm ở F5.
3. **Câu hỏi tự đánh giá** (AC 4.4): hiện và bắt buộc với Cảm xúc, Mục tiêu, Quyết định; ẩn với Kỷ niệm. Tối đa 200 ký tự, có bộ đếm; xử lý vượt giới hạn giống trường văn bản (chặn khi gõ, cắt bớt + cảnh báo khi dán). Gợi ý theo loại (vd. Mục tiêu: "Bạn đã đạt được mục tiêu chưa?", Quyết định: "Quyết định này đúng đến mức nào?").
4. **Thời điểm mở** (AC 4.5, 4.6): chọn nhanh 1 tuần / 1 tháng / 1 năm hoặc tùy chỉnh. Không có giá trị mặc định; bắt buộc chọn. Hợp lệ khi `hiện tại + 1 phút ≤ unlock_at ≤ hiện tại + 10 năm`; bộ chọn ngày giờ nên giới hạn sẵn khoảng này để người dùng khó chọn sai.
5. **Không lưu bản nháp** (AC 4.9): dữ liệu đang soạn chỉ nằm trong bộ nhớ; thoát hoặc ứng dụng bị tắt thì mất.
6. **Xem trước** (AC 4.7): hiển thị toàn bộ nội dung đúng như sẽ được lưu, kèm lời nhắc "Sau khi khóa, bạn không thể xem, sửa hay xóa cho đến [ngày giờ]". Nút "Sửa" quay về biểu mẫu với dữ liệu nguyên vẹn; nút "Khóa hộp" chuyển sang F5 (hộp thoại xác nhận ở F5, AC 4.8).

### Bảng quy tắc kiểm tra dữ liệu

| Trường | Áp dụng | Quy tắc | Thông báo lỗi |
|--------|---------|---------|---------------|
| Văn bản | Mọi loại | Bắt buộc sau khi bỏ khoảng trắng; ≤ 2000 ký tự | "Hãy viết gì đó cho tương lai" / "Tối đa 2000 ký tự" |
| Ảnh | Mọi loại | 0–3 ảnh, định dạng ảnh hợp lệ; khi lưu (F5) nén về cạnh dài ≤ 2048 px, JPEG 80% | "Tối đa 3 ảnh" |
| Câu hỏi tự đánh giá | Cảm xúc, Mục tiêu, Quyết định | Bắt buộc sau khi bỏ khoảng trắng; ≤ 200 ký tự | "Hãy đặt một câu hỏi cho bản thân trong tương lai" / "Tối đa 200 ký tự" |
| Thời điểm mở | Mọi loại | Bắt buộc; ≥ hiện tại + 1 phút; ≤ hiện tại + 10 năm | "Hãy chọn thời điểm mở" / "Thời điểm mở phải sau hiện tại ít nhất 1 phút" / "Chọn thời điểm trong vòng 10 năm" |

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Văn bản rỗng hoặc chỉ có khoảng trắng / xuống dòng | Không cho sang Xem trước, hiện lỗi bắt buộc. |
| E2 | Dán đoạn văn bản dài hơn 2000 ký tự | Cắt còn 2000, cảnh báo "Đã cắt bớt phần vượt quá 2000 ký tự". |
| E3 | Chọn ảnh thứ 4 | Nút thêm ảnh bị vô hiệu khi đủ 3; bộ chọn giới hạn số ảnh còn lại. Nếu hệ điều hành không hỗ trợ giới hạn và trả về nhiều hơn thì chỉ nhận đủ số còn lại, báo phần bị bỏ. |
| E4 | Từ chối quyền truy cập thư viện ảnh | Thông báo + nút "Mở Cài đặt". Vẫn tạo được hộp không có ảnh. |
| E5 | Quyền truy cập ảnh một phần (iOS) | Dùng bình thường với các ảnh được phép. |
| E6 | Ảnh lỗi / không đọc được / ảnh trên iCloud chưa tải về | Bỏ ảnh đó, báo lỗi; các ảnh khác vẫn được thêm. |
| E7 | Ảnh dung lượng rất lớn (vd. 8000 x 6000 px) | Chấp nhận; ở F5 được nén về cạnh dài 2048 px, JPEG 80% (GĐ4.3). |
| E8 | Chọn thời điểm trong quá khứ, đúng hiện tại, hoặc chỉ cách hiện tại dưới 1 phút | Lỗi "Thời điểm mở phải sau hiện tại ít nhất 1 phút" (AC 4.5). |
| E9 | Đã chọn hợp lệ nhưng ở màn hình Xem trước quá lâu, `unlock_at` thành quá khứ | Kiểm tra lại ở F5 trước khi lưu; nếu không hợp lệ thì về biểu mẫu, báo lỗi tại trường thời điểm. |
| E10 | Quay lại F3 đổi loại khi đã nhập dữ liệu | Giữ văn bản, ảnh, thời điểm. Đổi sang Kỷ niệm: ẩn câu hỏi tự đánh giá (giữ tạm, không lưu nếu vẫn là Kỷ niệm). Đổi từ Kỷ niệm sang loại khác: câu hỏi trở thành bắt buộc. |
| E11 | Thoát biểu mẫu khi đã có dữ liệu (nút quay lại, vuốt quay lại, phím quay lại của Android) | Hộp thoại "Bỏ hộp đang soạn?". |
| E12 | Ứng dụng chuyển nền giữa chừng | Giữ dữ liệu trong bộ nhớ; nếu hệ điều hành tắt ứng dụng thì mất dữ liệu đang soạn, không khôi phục (không lưu bản nháp, GĐ4.1). |
| E13 | Chọn nhanh "1 tháng" vào ngày 31 | Cộng theo lịch, rơi vào ngày cuối tháng sau (vd. 31/1 → 28 hoặc 29/2). |
| E14 | Đổi múi giờ hoặc giờ mùa hè giữa lúc chọn và lúc mở | `unlock_at` là thời điểm tuyệt đối nên không đổi; giờ hiển thị có thể khác. |
| E15 | Bàn phím che trường đang nhập | Biểu mẫu tự cuộn để trường đang nhập luôn hiển thị. |
| E16 | Câu hỏi tự đánh giá dài hơn 200 ký tự (gõ hoặc dán) | Gõ: chặn ký tự mới, bộ đếm đổi màu. Dán: cắt còn 200, cảnh báo "Đã cắt bớt phần vượt quá 200 ký tự". |
| E17 | Chọn đúng biên: hiện tại + 1 phút, hoặc đúng hiện tại + 10 năm | Hợp lệ (cả hai biên đều được tính là hợp lệ). Hộp hẹn sau 1 phút vẫn có thể thành quá khứ khi tới F5 → xử lý như E9. |
| E18 | Chọn tùy chỉnh quá 10 năm (vd. năm 2040 khi hiện tại là 2026) | Lỗi "Chọn thời điểm trong vòng 10 năm". |

## 4. Quyết định đã chốt & giả định

### Quyết định đã chốt (2026-11-29)

- **GĐ4.1:** Không lưu bản nháp (AC 4.9). Ứng dụng bị tắt khi đang soạn thì mất dữ liệu đang soạn; chủ động thoát khi đã nhập thì có hộp thoại "Bỏ hộp đang soạn?".
- **GĐ4.3:** Ảnh được nén khi lưu (ở F5): cạnh dài tối đa 2048 px, JPEG chất lượng 80% (AC 4.2).
- **GĐ4.4:** Câu hỏi tự đánh giá tối đa 200 ký tự (AC 4.4); `hiện tại + 1 phút ≤ unlock_at ≤ hiện tại + 10 năm` (AC 4.5).

### Giả định khác

- **GĐ4.2:** AC 4.1 ghi "cắt bớt/cảnh báo": chọn chặn khi gõ, cắt + cảnh báo khi dán.
- **GĐ4.5:** Chọn nhanh tính từ thời điểm hiện tại, giữ nguyên giờ phút, làm tròn đến phút.
- **GĐ4.6:** Hộp không có tiêu đề; Lưu trữ dùng đoạn đầu văn bản làm phần xem nhanh (AC 11.3).
