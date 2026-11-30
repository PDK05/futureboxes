# Luồng: Xóa hộp đã mở

> **Cách đọc:** *Tiền điều kiện* là điều phải đúng trước khi luồng bắt đầu (ví dụ: hộp đang ở trạng thái `opened`). *Hậu điều kiện* là điều phải đúng sau khi luồng kết thúc (ví dụ: bản ghi và toàn bộ ảnh của hộp đã bị xóa khỏi máy). *Trường hợp biên* là tình huống ít gặp hoặc ở giới hạn (ví dụ: xóa bản ghi xong thì ứng dụng bị tắt trước khi kịp xóa ảnh). Bảng thuật ngữ đầy đủ: [README](README.md#thuật-ngữ).
>
> **Thuật ngữ trong luồng này:**
> - *Vuốt để xóa*: vuốt một dòng sang trái để hiện nút Xóa.
> - *Không thể hoàn tác*: sau khi xóa không có cách lấy lại, vì không có thùng rác hay bản sao lưu.

| Mục | Nội dung |
|-----|----------|
| **Mục đích** | Cho phép xóa vĩnh viễn một hộp Đã mở (`opened`) khỏi Lưu trữ, xóa luôn các tệp ảnh liên quan. |
| **Tính năng PRD** | **F12** (chính), F7 (AC 7.7: gỡ thông báo còn sót), F5 (AC 5.3: hộp đang khóa không xóa được) |
| **Tác nhân** | Người dùng, cơ sở dữ liệu SQLite, hệ thống tệp, dịch vụ thông báo của hệ điều hành |
| **Tiền điều kiện** | Người dùng ở Lưu trữ (F11): chạm "Xóa" trong Chi tiết hoặc vuốt sang trái trên một dòng. |
| **Hậu điều kiện** | Bản ghi hộp, bản ghi ảnh và thư mục `capsules/<id>/` đều đã bị xóa; dòng biến mất khỏi danh sách. Nếu hủy: không có gì thay đổi. |

## 1. Sơ đồ

```mermaid
flowchart TD
    S(["Chạm Xóa hoặc vuốt sang trái rồi chạm nút Xóa"]) --> CK{"Hộp có status opened?"}
    CK -->|"Không"| BLK(["Không cho xóa,<br/>nút Xóa không tồn tại với hộp chưa mở"])
    CK -->|"Có"| CF{"Hộp thoại: Xóa hộp này?<br/>Thao tác không thể hoàn tác"}
    CF -->|"Hủy"| BACK(["Đóng hộp thoại, dòng trở lại bình thường"])
    CF -->|"Xóa"| TX["Giao dịch: xóa bản ghi ảnh và bản ghi hộp"]
    TX --> TXOK{"Xóa trong cơ sở dữ liệu thành công?"}
    TXOK -->|"Không"| ERR(["Thông báo: Không xóa được, hãy thử lại<br/>hộp vẫn còn nguyên"])
    TXOK -->|"Có"| UI["Gỡ dòng khỏi danh sách có hoạt ảnh,<br/>nếu đang ở Chi tiết thì quay về danh sách"]
    UI --> FS["Xóa thư mục capsules/id"]
    FS --> FSOK{"Xóa tệp thành công?"}
    FSOK -->|"Có"| NT
    FSOK -->|"Không"| LATER["Bỏ qua, F1 dọn thư mục thừa<br/>ở lần khởi động sau"] --> NT
    NT["Hủy thông báo còn chờ nếu có,<br/>gỡ thông báo đã hiện của hộp khỏi khay"] --> EMP{"Lưu trữ còn hộp nào?"}
    EMP -->|"Có"| DONE(["Ở lại danh sách Lưu trữ"])
    EMP -->|"Không"| EST(["Hiện trạng thái trống của Lưu trữ F14"])
```

## 2. Mô tả các bước

1. **Chỉ hộp `opened`** (AC 12.1): nút Xóa và thao tác vuốt chỉ có trong Lưu trữ; màn hình Chính không có thao tác xóa. Hàm xóa vẫn kiểm tra lại trạng thái để chặn mọi trường hợp gọi nhầm.
2. **Xác nhận** (AC 12.2): "Xóa hộp này? Thao tác không thể hoàn tác." Nút Xóa màu cảnh báo.
3. **Xóa dữ liệu** (AC 12.3): xóa trong cơ sở dữ liệu trước (trong một giao dịch), sau đó xóa thư mục ảnh. Làm theo thứ tự này để không bao giờ có bản ghi trỏ tới ảnh đã mất; nếu xóa tệp lỗi thì chỉ còn thư mục thừa, F1 sẽ dọn.
4. **Cập nhật giao diện** (AC 12.4): dòng biến mất ngay sau khi xóa trong cơ sở dữ liệu thành công.
5. **Thông báo** (AC 7.7): hộp `opened` thường không còn thông báo chờ; vẫn gọi hủy theo `notification_id` (nếu có) và gỡ thông báo đã hiện trong khay để tránh người dùng chạm vào thông báo của hộp đã xóa.
6. **Vuốt để xóa** (AC 12.5, tùy chọn): vuốt sang trái hiện nút Xóa; chạm nút → hộp thoại xác nhận như bước 2.

## 3. Trường hợp biên & lỗi

| # | Tình huống cụ thể | Hệ thống xử lý |
|---|-------------------|----------------|
| E1 | Gọi xóa một hộp đang khóa (ví dụ do lỗi lập trình hoặc liên kết sai) | Hàm xóa từ chối vì trạng thái không phải `opened`; không có gì bị xóa. |
| E2 | Người dùng chạm "Hủy" trong hộp thoại | Không thay đổi gì; dòng vuốt dở trở về vị trí cũ. |
| E3 | Xóa trong cơ sở dữ liệu lỗi | Hộp vẫn còn nguyên, hiện thông báo lỗi, người dùng có thể thử lại. |
| E4 | Xóa bản ghi thành công nhưng xóa thư mục ảnh lỗi (ví dụ tệp đang bị khóa) | Giao diện vẫn coi là đã xóa; thư mục thừa được F1 dọn ở lần khởi động sau. |
| E5 | Ứng dụng bị tắt đột ngột sau khi xóa bản ghi, trước khi xóa tệp | Như E4: F1 dọn thư mục thừa. |
| E6 | Ứng dụng bị tắt đột ngột trước khi giao dịch hoàn tất | Giao dịch không được ghi; hộp còn nguyên sau khi mở lại. |
| E7 | Chạm "Xóa" hai lần thật nhanh | Chỉ thực hiện một lần; nút bị vô hiệu sau lần chạm đầu. |
| E8 | Xóa hộp cuối cùng trong Lưu trữ | Hiện trạng thái trống của Lưu trữ. |
| E9 | Thông báo cũ của hộp vẫn còn trong khay, người dùng chạm sau khi đã xóa | Đã gỡ ở bước 5; nếu vẫn sót thì F7 xử lý: về màn hình Chính, báo "Hộp này không còn tồn tại". |
| E10 | Đang xem ảnh toàn màn hình của hộp và chọn xóa | Không thể xảy ra: nút Xóa chỉ ở màn hình Chi tiết và danh sách, không ở trình xem ảnh. |

## 4. Giả định

- **GĐ12.1:** Không có thùng rác hay "hoàn tác" sau khi xóa (PRD ghi "không thể hoàn tác").
- **GĐ12.2:** Không hỗ trợ xóa nhiều hộp cùng lúc ở v1.
- **GĐ12.3:** Xóa từ màn hình Chi tiết luôn quay về danh sách Lưu trữ, kể cả khi Chi tiết được mở thẳng từ F9 hoặc F7 (vì danh sách luôn nằm dưới Chi tiết trong ngăn xếp; quyết định đã chốt 2026-11-29, xem F11 GĐ11.3).
