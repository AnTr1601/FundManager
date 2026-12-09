# RISKS — Rủi ro & quản lý chất lượng

> Bảng rủi ro gốc: [`../tasks/plan.md`](../tasks/plan.md) §"Rủi ro & giảm thiểu".
> Kết quả kiểm thử chi tiết: [`TEST-REPORT.md`](TEST-REPORT.md).

## 1. Sổ rủi ro (risk register)

| # | Rủi ro | Mức | Dấu hiệu | Ứng phó đã làm | Kết quả |
|---|---|---|---|---|---|
| R1 | Sai cấu hình **RLS** làm lộ/sửa dữ liệu khi lên Supabase | Cao | anon đọc/sửa được bảng cấm | Chống rò rỉ cưỡng chế ở **tầng ứng dụng từ đầu** (projection); RLS + policy; test rò rỉ (AT-26); rà policy trước khi dùng | **Đã kiểm:** anon bị *permission denied* khi xóa giao dịch / sửa `audit_logs` (AT-19/20) |
| R2 | **VietQR sai chuẩn** → không quét được | TB | app ngân hàng báo mã lỗi | T15 test-first với vector mẫu + CRC-16; quét thử bằng app NH thật ở T16 | **Đạt:** quét được bằng app ngân hàng thật |
| R3 | **Nhập liệu > 30s** → thủ quỹ bỏ dùng | TB | thao tác rườm rà | Prefill ngày, nhớ danh mục chi gần nhất, mở camera ngay, nén ảnh client, điền sẵn số tiền còn thiếu | **Một phần:** luồng đã tối ưu; chưa đo thời gian trên người dùng thật |
| R4 | **Hợp đồng port đổi giữa chừng** kéo theo cả 2 adapter | TB | sửa 1 adapter làm hỏng adapter kia | Chốt port ở T7, có **contract test chung** (T9) chạy cho mọi adapter | **Đạt:** đổi port là việc "hỏi trước"; contract test bắt lệch |
| R5 | Lệch số khi đổi `number` ↔ `bigint` đọc Supabase | Thấp | tổng tiền sai sau khi ghép DB | Ép kiểu có kiểm tra ngưỡng an toàn (`N()` trong adapter Supabase) | **Đạt:** contract test Supabase 8/8 |
| R6 | **Rò rỉ secret** (service_role key) vào repo/chat | Cao | key xuất hiện trong Git | `.env.local` gitignore; key chỉ nhập ở Supabase/Vercel dashboard; không dán vào chat | **Đạt:** repo không chứa secret |
| R7 | Dữ liệu lớn (**2000 giao dịch**) chậm/sai | TB | tổng tiền sai khi quỹ nhiều giao dịch | Thêm `listAllByFund` (không phân trang) cho các chỗ tính tổng/chiếu; adapter Supabase tự lặp lô 1000 dòng; stress test `tests/perf/stress.test.ts` | **Đã xử lý (in-memory):** stress 2000 giao dịch → totals ĐÚNG, <10ms. Supabase: đã phân lô nhưng **chưa load-test >1000 trên cloud** |

## 2. Tiêu chí chất lượng (quality gates)

Mỗi commit tính năng phải qua:

- `npm run typecheck` — TypeScript **strict**, 0 lỗi.
- `npm run lint` — ESLint (next core-web-vitals), 0 lỗi/0 cảnh báo.
- `npm test` — Vitest xanh.
- `npm run build` — build production thành công.
- Lớp miền phát triển **test-first**: viết test đỏ trước, code cho xanh.

## 3. Bất biến minh bạch bảo đảm bằng thiết kế

- **Không có API xóa giao dịch** — port không expose hàm delete; chỉ "hủy" kèm lý do.
- **Ghi giao dịch + nhật ký nguyên tử** qua `FundUnitOfWork` (NFR-I2).
- **Nhật ký chỉ-thêm** (`audit_logs`), ở Supabase cưỡng chế bằng **trigger SECURITY DEFINER** + RLS không cho UPDATE/DELETE.
- **Chống rò rỉ ở server**: link công khai dùng hàm `buildTokenView` projection — field ẩn (tên, ghi chú, ảnh, nhật ký) **không bao giờ rời máy chủ**, không ẩn bằng CSS.

## 4. Tồn đọng rủi ro (chưa đóng)

- **R7 — AT-N2 (đã xử lý phần lõi):** còn lại là **load-test >1000 giao dịch trên Supabase cloud thật** để xác nhận vòng lặp phân lô; và (tùy chọn) phân trang hiển thị danh sách giao dịch cho quỹ cực lớn.
- **Lighthouse mobile throttle thật** chưa chạy (môi trường thiếu Chrome); đo lại trên URL production sau deploy.
- **Webhook đối soát** hiện dùng payload mô phỏng; ghép dịch vụ thật (Casso/SePay) chỉ cần map payload (R6 lộ trình).
