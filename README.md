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

`POST /api/bank-webhook` nhận giao dịch ngân hàng và tự khớp theo nội dung CK.
Chọn nhà cung cấp qua query `?provider=` — mỗi nhà cung cấp có cách xác thực và
ánh xạ payload riêng (`src/adapters/bank/`), còn lõi khớp/đối soát dùng chung:

| `?provider=` | Xác thực (header) | Env bí mật | Payload |
| --- | --- | --- | --- |
| *(mặc định)* `generic` | `x-webhook-secret` | `BANK_WEBHOOK_SECRET` | tự mô tả: `ref`/`id`, `amount`, `content`/`description` — dùng cho mô phỏng |
| `sepay` | `Authorization: Apikey <key>` | `SEPAY_API_KEY` | object đơn, chỉ nhận `transferType="in"` |
| `casso` | `Secure-Token: <token>` | `CASSO_SECURE_TOKEN` | lô `{ data: [ … ] }`, nhiều giao dịch/lần |

Casso chỉ nhận giao dịch tiền vào (`amount > 0`). Mã chống trùng gắn tiền tố nhà
cung cấp (`sepay:`/`casso:`) nên không đụng nhau. Chưa đặt env bí mật tương ứng
thì webhook **không bắt buộc xác thực** (tiện chạy dev/mô phỏng). Trong bảng điều
khiển Casso/SePay, trỏ webhook tới `https://<app>/api/bank-webhook?provider=casso`
(hoặc `=sepay`) và dán đúng token/API key vào env.

## Triển khai (Vercel)

1. **Import repo** vào [vercel.com](https://vercel.com) (hoặc `npm i -g vercel`
   rồi `vercel` / `vercel --prod`). Framework tự nhận là Next.js — giữ nguyên
   build/output mặc định.
2. **Environment Variables** (Project → Settings → Environment Variables), đặt
   cho cả Production + Preview:
   - `DATA_BACKEND=supabase`
   - `NEXT_PUBLIC_SUPABASE_URL` — `https://<ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(secret — chỉ server)*
   - `BANK_WEBHOOK_SECRET` / `SEPAY_API_KEY` / `CASSO_SECURE_TOKEN` *(tùy chọn — bật xác thực webhook đối soát theo nhà cung cấp)*
3. **Supabase → Authentication → URL Configuration**:
   - *Site URL* = `https://<app>.vercel.app`
   - *Redirect URLs* thêm `https://<app>.vercel.app/auth/callback`
4. **Google Cloud OAuth** → Authorized redirect URI vẫn là
   `https://<ref>.supabase.co/auth/v1/callback` (không đổi khi lên Vercel).
5. Deploy, mở URL trên điện thoại + trình duyệt trong **Zalo** để kiểm tra
   end-to-end (AT-N7): đăng nhập Google, tạo quỹ, link thành viên/công khai.

## Tài liệu

**Báo cáo học phần:** [`docs/BAO-CAO.md`](docs/BAO-CAO.md) ·
**Thuyết trình/demo:** [`docs/DEMO-THUYET-TRINH.md`](docs/DEMO-THUYET-TRINH.md)

**Hồ sơ dự án:**
[`PROJECT.md`](docs/PROJECT.md) (mục tiêu/phạm vi) ·
[`PLAN.md`](docs/PLAN.md) (kế hoạch/mốc) ·
[`RISKS.md`](docs/RISKS.md) (rủi ro/chất lượng) ·
[`TEST-REPORT.md`](docs/TEST-REPORT.md) (kiểm thử) ·
[`RELEASE.md`](docs/RELEASE.md) (bàn giao).

**Kế hoạch gốc & backlog:** `tasks/plan.md`, `tasks/todo.md` (32 task / 7 pha).
