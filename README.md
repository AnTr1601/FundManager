# Quỹ Minh Bạch

Web app quản lý quỹ chung minh bạch cho lớp học, câu lạc bộ, nhóm nhỏ. Thủ quỹ
ghi thu/chi kèm chứng từ; thành viên xem qua link (không cần tài khoản); giao
dịch **không xóa được**, nhật ký **chỉ-thêm**. Có **VietQR** và **đối soát tự
động** (tự ghi khoản thu khi có chuyển khoản).

## Tính năng chính

- Thủ quỹ: tạo quỹ, quản lý thành viên (dán hàng loạt), ghi thu/chi (nén ảnh
  phía trình duyệt), **VietQR** sinh QR đóng tiền, sửa/hủy + **nhật ký**.
- **Đối soát tự động** (US-22/FR-20): webhook ngân hàng → khớp theo nội dung CK
  → tự ghi khoản thu hoặc đưa vào hàng chờ duyệt.
- Trang xem theo **link thành viên / công khai**; bản công khai **ẩn tên, chứng
  từ** (lược bỏ ở server, không rò rỉ qua mạng).
- Biểu đồ chi theo danh mục; lọc + tìm (không dấu).
- Đăng nhập **Google** (Supabase Auth).

## Stack

Next.js 16 (App Router) · TypeScript strict · Tailwind 4 · Zod · Vitest ·
Supabase (Postgres + Auth + Storage). Kiến trúc **ports & adapters**: lớp
`domain/` thuần; adapter **in-memory** (dev/test) và **Supabase** đổi bằng biến
`DATA_BACKEND`.

## Chạy nhanh (in-memory, không cần Supabase)

```bash
npm install
npm run dev            # http://localhost:3000  (DATA_BACKEND mặc định: in-memory)
```

Vào `/login` → chọn một thủ quỹ dev → có sẵn quỹ mẫu "Quỹ lớp 12A1".

## Chạy với Supabase thật

1. Tạo project tại [supabase.com](https://supabase.com).
2. **SQL Editor** → chạy lần lượt các file trong `supabase/migrations/`
   (`0001_schema` → `0002_rls` → `0003_audit_trigger` → `0004_grants`).
3. **Storage** → tạo bucket `receipts` (Private).
4. **Authentication → Providers → Google**: bật, dán Client ID/Secret; thêm
   redirect `https://<project-ref>.supabase.co/auth/v1/callback`.
5. Copy `.env.local.example` → `.env.local` và điền URL + anon key +
   service_role key, đặt `DATA_BACKEND=supabase`.
6. `npm run dev`.

## Kiểm thử

```bash
npm test               # Vitest (in-memory)
# Contract test với Supabase thật (cần .env.local):
set -a && . ./.env.local && set +a && npx vitest run tests/contract/supabase.contract.test.ts
```

Bộ **contract test** (`tests/contract/`) chạy **cùng kịch bản** cho cả in-memory
lẫn Supabase, đảm bảo hai adapter hành xử giống nhau.

## Webhook đối soát tự động

`POST /api/bank-webhook` nhận giao dịch ngân hàng (payload linh hoạt: `ref`/`id`,
`amount`, `content`/`description`). Đặt `BANK_WEBHOOK_SECRET` để bật xác thực
header `x-webhook-secret`. Ghép dịch vụ thật (Casso/SePay) chỉ cần map payload.

## Triển khai (Vercel)

Đẩy repo lên Vercel, khai báo biến môi trường như `.env.local`
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `DATA_BACKEND=supabase`). Thêm URL production vào
Supabase → Authentication → URL Configuration.

## Tài liệu

Xem `docs/` (01 ý tưởng → 04 thiết kế hệ thống) và `tasks/` (kế hoạch, tiến độ).
