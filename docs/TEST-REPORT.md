# TEST-REPORT — Chiến lược & kết quả kiểm thử

> Cập nhật: 03/12/2026. Nguồn ca kiểm thử: `tests/`, `e2e/`. Mã AT-xx là tiêu chí
> nghiệm thu của dự án (xác định ở giai đoạn phân tích yêu cầu).

## 1. Chiến lược kiểm thử (kim tự tháp)

| Tầng | Công cụ | Phạm vi | Số file |
|---|---|---|---|
| **Unit (miền)** | Vitest | Hàm thuần: số dư, trạng thái đóng, bất biến giao dịch, VietQR+CRC, khớp đối soát, định dạng | 7 |
| **Use-case (ứng dụng)** | Vitest | Luồng funds/members/income/expense/edit-void/token-view/public-view/charts-filter/reconciliation/vietqr-fund + auth | 11 |
| **Contract** | Vitest | **Cùng một bộ ca** chạy cho **cả 2 adapter** (in-memory & Supabase) → bảo đảm hành xử giống nhau | 2 (+`ports-contract.ts` dùng chung) |
| **E2E** | Playwright (Chromium) | Luồng trọn trên trình duyệt thật: ghi thu; chống rò rỉ + thu hồi link; a11y + responsive | 3 |
| **Stress (perf)** | Vitest | AT-N2: 200 TV / 2000 giao dịch — totals đúng + <10ms | 1 |

## 2. Kết quả (lệnh chạy thật)

```
npm test        → Test Files 20 passed | 1 skipped (21)
                  Tests      115 passed | 9 skipped (124)
```
- 9 ca *skipped* = bộ **contract Supabase** (`tests/contract/supabase.contract.test.ts`) tự bỏ qua khi không nạp biến môi trường.
- Khi nạp `.env.local` thật: `supabase.contract` đạt toàn bộ → tổng **124/124**.
  Lệnh: `set -a && . ./.env.local && set +a && npx vitest run tests/contract/supabase.contract.test.ts`

```
npx playwright test → 3 passed   (setup, public-leak, a11y)
npm run lint        → 0 lỗi / 0 cảnh báo
npm run typecheck   → 0 lỗi (TypeScript strict)
npm run build       → Compiled successfully (mọi route dynamic ƒ)
```

## 3. Ca lỗi / quyền / dữ liệu đã kiểm (bằng chứng)

| Loại | Ca | Cách kiểm | Kết quả |
|---|---|---|---|
| **Bất biến** | AT-22 số dư, AT-23 trạng thái đóng | unit `balance.test`, `payment-status.test` | Đạt |
| **Bất biến** | Không xóa được giao dịch; nhật ký chỉ-thêm | `transaction-rules.test`, `edit-void.test` | Đạt |
| **Quyền** | AT-01 chặn khu thủ quỹ khi chưa đăng nhập | E2E (proxy redirect) + `guard` | Đạt |
| **Quyền (RLS)** | AT-19 anon không xóa được giao dịch | Supabase SQL (anon key) | **Permission denied** ✔ |
| **Quyền (RLS)** | AT-20 anon không sửa được `audit_logs` | Supabase SQL (anon key) | **Permission denied** ✔ |
| **Rò rỉ** | AT-26 link công khai không lộ tên/chứng từ | `public-view.test` (JSON không chứa tên) + E2E kiểm **HTML thô** | Đạt |
| **Rò rỉ** | AT-27 thu hồi link → link cũ hết hiệu lực | E2E `public-leak` | Đạt |
| **VietQR** | Chuỗi EMVCo + CRC-16 đúng chuẩn | unit `vietqr.test` (vector mẫu) + quét app NH thật | Đạt |
| **Đối soát** | Khớp → tự ghi thu; trùng → bỏ qua; không khớp → hàng chờ | `reconciliation.test` + curl webhook thật | Đạt |
| **Dữ liệu** | Lệch `number`↔`bigint` khi đọc Supabase | contract Supabase | Đạt |
| **A11y** | AT-N9 tương phản AA; không cuộn ngang @360px | E2E `a11y` (axe-core) | Đạt — 0 lỗi serious/critical |
| **Hiệu năng** | JS tải đầu ≤ 250KB | đo gzip trên bản prod | Đạt (/login 200KB, còn lại 132KB) |

## 4. Phi chức năng — đo được & chưa đo

| Tiêu chí | Ngưỡng | Kết quả | Trạng thái |
|---|---|---|---|
| JS tải đầu | ≤ 250KB | 132–200KB gzip | **Đạt** |
| LCP | ≤ 2,5s | 100–124ms (localhost, chưa throttle) | **Đạt (tạm) — chưa Lighthouse mobile thật** |
| A11y / tương phản | AA, a11y ≥ 90 | axe 0 lỗi nặng, 4 trang | **Đạt (proxy)** |
| Responsive 360px | không cuộn ngang | đo `scrollWidth` | **Đạt** |
| AT-N2 tải lớn | 200 TV / 2000 giao dịch mượt & đúng | stress test `tests/perf/stress.test.ts` | **Đạt (in-memory)** — totals đúng, <10ms; Supabase chưa load-test cloud |
| AT-N7 Zalo | mở được trong Zalo | — | **Chưa kiểm** (chờ URL production) |

## 5. Khoảng trống & việc cần làm tiếp

- Chạy **Lighthouse mobile throttle** trên URL production sau deploy → chốt LCP.
- **Load test AT-N2 trên Supabase cloud thật** (>1000 giao dịch) để xác nhận vòng lặp phân lô của adapter (phần in-memory đã xong — xem [`RISKS.md`](RISKS.md) R7).
- Kiểm **AT-N7** trên trình duyệt trong Zalo bằng điện thoại thật.
