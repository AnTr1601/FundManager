# RELEASE — Bàn giao

> Cập nhật: 03/12/2026.

## 1. Phiên bản chốt

- Nhánh: `develop` (mã chạy mới nhất). Commit chốt phần code: `37753aa` (T32).
- **Khuyến nghị gắn tag** cho bản thuyết trình (người thực hiện tự chạy):
  ```bash
  git tag -a v1.0.0-mvp -m "MVP Quỹ Minh Bạch — bản thuyết trình học phần"
  git push origin v1.0.0-mvp
  ```
- Lịch sử đầy đủ: `git log --oneline` (21/11 → 03/12/2026).

## 2. Cách chạy

### Nhanh (in-memory, không cần Supabase)
```bash
npm install
npm run dev       # http://localhost:3000 — DATA_BACKEND mặc định: in-memory
```
Vào `/login` → chọn một thủ quỹ dev → có sẵn quỹ mẫu "Quỹ lớp 12A1".

### Với Supabase thật
Theo [`../README.md`](../README.md) mục "Chạy với Supabase thật": chạy 4 migration trong `supabase/migrations/`, tạo bucket `receipts` (Private), bật Google provider, điền `.env.local` (`DATA_BACKEND=supabase` + URL/anon/service_role), `npm run dev`.

### Kiểm thử
```bash
npm test                 # unit + contract (in-memory)
npx playwright test      # E2E (tự khởi động dev server cổng 3100, in-memory)
```

## 3. Dữ liệu thử

- Seed in-memory: `src/adapters/in-memory/seed.ts` — một quỹ "Quỹ lớp 12A1" + thành viên + vài giao dịch mẫu (đủ dựng UI & thử VietQR).
- Đăng nhập dev: cookie `fm_session` = id thủ quỹ (3 user giả lập trong `src/lib/auth/constants.ts`).
- **Không có dữ liệu cá nhân thật** trong repo; secret giữ ở `.env.local` (gitignore).

## 4. Tính năng đạt / chưa đạt

**Đạt (có kiểm chứng):** tạo quỹ, thành viên (dán hàng loạt/sửa/ngưng/xóa), ghi thu/chi + nén ảnh, VietQR + QR đóng tiền, sửa/hủy + nhật ký, link thành viên/công khai, chống rò rỉ (AT-26/27), biểu đồ chi, lọc/tìm không dấu, đối soát tự động (webhook), đăng nhập Google, storage ảnh (signed URL), RLS cưỡng chế, E2E + a11y.

**Chưa đạt / chờ:**
- **Deploy Vercel thật** — mã sẵn sàng, chờ tài khoản Vercel (runbook trong [`../README.md`](../README.md)).
- **Lighthouse mobile throttle thật** — chờ URL production.
- **AT-N2** (200 TV/2000 giao dịch) — **đã xử lý & stress-test (in-memory):** totals đúng + <10ms; còn lại là load-test >1000 trên Supabase cloud thật.
- **Webhook** đang mô phỏng — chưa ghép Casso/SePay thật.

## 5. Lỗi / hạn chế còn lại

- ~~Cap `pageSize:1000` làm quỹ >1000 giao dịch bị cắt totals~~ → **đã sửa** bằng `listAllByFund` (xem [`RISKS.md`](RISKS.md) R7); còn chờ load-test cloud.
- Xem ảnh chứng từ phóng to + phân trang danh sách giao dịch (T21) từng hoãn; nay đã có storage thật nên mở lại được.
- Chưa có đa thủ quỹ / đóng tiền định kỳ (ngoài phạm vi MVP).

## 6. Phần tự thực hiện & nguồn tái sử dụng

- **Tự thực hiện:** toàn bộ tài liệu (ý tưởng→thiết kế), kiến trúc ports & adapters, lớp miền (TDD), 2 adapter, UI, VietQR (tự sinh EMVCo+CRC), đối soát tự động, projection chống rò rỉ, migration+RLS+trigger, bộ test.
- **Thư viện:** Next.js, React, Tailwind, Zod, Vitest, Playwright, @supabase/supabase-js, @supabase/ssr, qrcode, browser-image-compression, @axe-core/playwright — dùng như dependency tiêu chuẩn.
- **Công cụ AI:** dùng trợ lý lập trình (Claude Code) để soạn tài liệu, sinh/khung mã theo đặc tả, viết test và rà soát; mọi quyết định kiến trúc, tiêu chí nghiệm thu và kiểm chứng do người thực hiện chủ trì và xác nhận.
