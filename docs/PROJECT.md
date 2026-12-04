# PROJECT — Khởi tạo dự án & yêu cầu

> Hồ sơ tổng hợp. Chi tiết đầy đủ xem các tài liệu nền tảng đã có:
> [`01-hinh-thanh-y-tuong.md`](01-hinh-thanh-y-tuong.md),
> [`02-user-stories.md`](02-user-stories.md),
> [`03-phan-tich-yeu-cau.md`](03-phan-tich-yeu-cau.md),
> [`04-thiet-ke-he-thong.md`](04-thiet-ke-he-thong.md), [`MVP.md`](MVP.md).

## 1. Bài toán

Quỹ chung của lớp học / câu lạc bộ / nhóm nhỏ thường quản lý bằng sổ tay hoặc Excel do một thủ quỹ giữ. Hệ quả: thành viên **không tự xem được** quỹ còn bao nhiêu, ai đã đóng; số liệu **có thể bị sửa/xóa lặng lẽ**; chứng từ (ảnh chuyển khoản, hóa đơn) rải rác. Thiếu minh bạch gây nghi ngờ và mất thời gian đối chiếu.

**Quỹ Minh Bạch** là web app giúp thủ quỹ ghi thu/chi kèm chứng từ trong vài giây, và cho thành viên xem tình hình quỹ qua một đường link (không cần tài khoản). Giao dịch **không xóa được**, nhật ký **chỉ-thêm** — minh bạch là thuộc tính được bảo đảm bằng thiết kế, không phải lời hứa.

## 2. Người dùng & bên liên quan

| Vai | Mô tả | Nhu cầu chính |
|---|---|---|
| **Thủ quỹ** (người dùng chính) | HS/SV giữ quỹ lớp/CLB, không rành kỹ thuật | Ghi thu/chi nhanh (<30s), sinh QR đóng tiền, sửa/hủy có dấu vết |
| **Thành viên** | Người đóng quỹ | Tự xem số dư, biết mình đã/chưa đóng, xem chứng từ — không cần đăng nhập |
| **Người ngoài** | Phụ huynh, nhà tài trợ | Xem bản công khai (ẩn danh tính thành viên) |

## 3. Mục tiêu & tiêu chí thành công

Tiêu chí thành công MVP (từ [`MVP.md`](MVP.md) §9):

- Thủ quỹ ghi một khoản chi trong **dưới 30 giây**.
- Thành viên **tự xem được số dư** mà không cần hỏi thủ quỹ.
- **Không giao dịch nào bị xóa mất dấu vết.**
- Một lớp/CLB thật dùng được liên tục (mục tiêu dài hạn).

## 4. Phạm vi

**Trong phạm vi (MVP):** tạo quỹ; quản lý thành viên (dán hàng loạt); ghi thu/chi + ảnh chứng từ; **VietQR** sinh mã đóng tiền; sửa/hủy + nhật ký chỉ-thêm; trang xem theo link thành viên/công khai; biểu đồ chi theo danh mục; lọc/tìm; **đối soát tự động** (webhook ngân hàng → tự ghi khoản thu); đăng nhập Google.

**Ngoài phạm vi:** app **không giữ/không chuyển tiền** (tiền vào thẳng tài khoản thủ quỹ); đóng tiền định kỳ/nhiều kỳ (hoãn); đa thủ quỹ/phân quyền phức tạp; thông báo email (app không gửi email).

## 5. Ràng buộc

- Mobile-first (dùng chủ yếu trên điện thoại, kể cả trình duyệt trong Zalo — AT-N7).
- Miễn phí/chi phí thấp → nền tảng free tier (Supabase, Vercel).
- Một người thực hiện trong khung thời gian học phần.
- Tiếng Việt cho người dùng; mã nguồn/định danh tiếng Anh.

## 6. Luồng cốt lõi

1. Thủ quỹ đăng nhập Google → tạo quỹ → thêm thành viên → gắn tài khoản ngân hàng (hiện QR).
2. Thành viên chuyển khoản theo nội dung QR → **webhook đối soát tự động ghi khoản thu** (hoặc thủ quỹ ghi tay + ảnh).
3. Thủ quỹ ghi khoản chi kèm hóa đơn; sửa/hủy đều để lại nhật ký.
4. Thủ quỹ chia sẻ **link thành viên** (xem đầy đủ) hoặc **link công khai** (ẩn tên, chứng từ).

## 7. Tiêu chí chấp nhận (trích)

Danh sách đầy đủ ở [`03-phan-tich-yeu-cau.md`](03-phan-tich-yeu-cau.md) §11. Các ca tiêu biểu:

- **AT-01** chặn truy cập khu thủ quỹ khi chưa đăng nhập.
- **AT-22/23** số dư & trạng thái đóng tiền tính đúng.
- **AT-26** link công khai **không rò rỉ** tên thành viên/chứng từ (ẩn ở tầng server).
- **AT-27** thu hồi link → link cũ hết hiệu lực.
- **AT-19/20** RLS chặn xóa giao dịch / sửa nhật ký.
- **AT-N7** mở được trong trình duyệt Zalo; **AT-N9** tương phản đạt AA.
