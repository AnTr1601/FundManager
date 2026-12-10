# THUYẾT TRÌNH · DEMO · HỎI ĐÁP — Quỹ Minh Bạch

> Dùng cho buổi bảo vệ học phần. Bản slide đã xuất ra [`DEMO-THUYET-TRINH.pptx`](DEMO-THUYET-TRINH.pptx)
> (13 slide, nhúng sơ đồ `images/`). File này là kịch bản chi tiết gồm 3 phần:
> (A) dàn slide, (B) kịch bản demo, (C) chuẩn bị trả lời.

---

## A. Dàn slide (bài toán → kế hoạch → công nghệ → kết quả → hạn chế/bài học)

**S1 — Mở đầu.** Tên dự án + một câu định vị: *"Sổ cái minh bạch cho quỹ lớp/CLB — ai cũng xem được, thủ quỹ nhập trong vài giây, không sửa/xóa lén."* + Họ tên/MSSV.

**S2 — Bài toán.** 3 điểm yếu của quỹ ghi tay/Excel: không tự tra cứu, sửa/xóa không dấu vết, chứng từ rời rạc → mất niềm tin.

**S3 — Người dùng.** Thủ quỹ · thành viên · người ngoài — nhu cầu mỗi vai.

**S4 — Phạm vi & nguyên tắc.** Trong/ngoài phạm vi; **app không giữ/chuyển tiền** (tiền vào thẳng TK thủ quỹ qua VietQR).

**S5 — Kế hoạch.** 32 task / 7 pha / điểm dừng; chiến lược "in-memory trước, Supabase sau"; lịch 21/11→03/12.

**S6 — Kiến trúc.** Sơ đồ ports & adapters (`images/kien-truc-ports-adapters.png`). Nhấn: *đổi backend không sửa UI/logic.*

**S6b — Luồng dữ liệu & chống rò rỉ.** Sơ đồ `images/luong-du-lieu.png`.

**S7 — Minh bạch bằng thiết kế.** 5 bất biến: không API xóa · số dư luôn tính · nhật ký chỉ-thêm · trigger+RLS · projection ở server.

**S8 — Công nghệ.** Next.js 16 · TS strict · Tailwind · Zod · Supabase · Vitest/Playwright/axe — mỗi dòng một lý do.

**S9 — Kết quả.** 124 test (gồm stress AT-N2) + 3 E2E xanh · axe 0 lỗi nặng · JS 132–200KB · build prod OK · chạy thật trên Supabase.

**S10 — Demo.** (chuyển sang phần B.)

**S11 — Hạn chế & bài học.** Chưa deploy/Lighthouse mobile; AT-N2 đã stress-test (in-memory), chờ load-test cloud; bài học: chốt port sớm, minh bạch cưỡng chế bằng thiết kế, kiểm chứng bằng công cụ thật.

**S12 — Hướng tiếp theo + Q&A.**

*Mẹo trình bày:* mỗi slide 1 ý; bảng ngắn thay đoạn kể; chỉ chèn ảnh cần để giải thích; không chép mã lên slide (dẫn đường dẫn tệp khi cần).

---

## B. Kịch bản demo trực tiếp

> Chuẩn bị: `npm run dev` (in-memory, có sẵn quỹ mẫu "Quỹ lớp 12A1") **hoặc** URL production nếu đã deploy. Mở 2 tab: khu thủ quỹ + một tab ẩn danh đóng vai "người xem link".

### B1. Luồng cốt lõi (3–4 phút)
1. **Đăng nhập** `/login` → vào `/funds`.
2. **Tạo quỹ** "Quỹ demo" → mở quỹ.
3. **Thêm thành viên**: dán 3 tên một lần (dán hàng loạt).
4. **Gắn tài khoản ngân hàng** → hiện **mã VietQR**. *(Nếu có điện thoại: quét thử QR bằng app ngân hàng để chứng minh đúng chuẩn.)*
5. **Ghi khoản thu** tiền mặt → **số dư cập nhật ngay**.
6. **Ghi khoản chi** + danh mục + đính ảnh hóa đơn (ảnh **nén ở trình duyệt**).

### B2. Kiểm tra dữ liệu / ràng buộc (1–2 phút)
- **Ghi chi vượt số dư** → cảnh báo/âm quỹ hiển thị rõ.
- **Chuyển khoản bắt buộc có ảnh** nhưng bỏ trống → bị chặn.
- Mở **Nhật ký** → mọi sửa/hủy đều có vết.

### B3. Minh bạch & chống rò rỉ (2 phút) — điểm nhấn
1. Bật **link công khai**, copy 2 link: *thành viên* và *công khai*.
2. Tab ẩn danh: mở **link thành viên** → **thấy tên** + ai đã/chưa đóng.
3. Mở **link công khai** → **không thấy tên** (hiện "Thành viên đóng quỹ"), không chứng từ.
4. *(Nếu tiện)* "Xem nguồn trang" link công khai → **tên không có trong HTML** → ẩn ở **server** (AT-26).
5. **"Tạo link mới (vô hiệu link cũ)"** → quay lại link cũ → **"Link không còn hiệu lực"** (AT-27).

### B4. Tình huống lỗi phù hợp (1 phút)
- **Đối soát tự động:** mục "Mô phỏng chuyển khoản" → gửi nội dung **đúng dạng QR** → tự ghi thu (nguồn "Tự động"); gửi nội dung **không khớp** → vào **hàng chờ đối soát** để gán tay. Cho thấy hệ thống không đoán bừa ca "không chắc chắn".

*Dự phòng nếu mạng/máy lỗi:* chuẩn bị sẵn ảnh chụp từng bước (có chú thích).

---

## C. Chuẩn bị trả lời (4 nhóm câu hỏi)

### C1. "Hiểu code & kiến trúc đến đâu?" — trách nhiệm từng thành phần, luồng dữ liệu, một chức năng hiện thực thế nào
- **Ba vòng:** `domain/` (hàm thuần) → `application/` (use-case) → `adapters/` (in-memory/supabase) qua `ports/`; `lib/container.ts` chọn theo `DATA_BACKEND`.
- **Ví dụ "ghi khoản thu" xuyên tầng:** form (Server Action) → Zod validate → use-case `application/transactions.ts` → port `FundUnitOfWork` → adapter ghi **giao dịch + nhật ký nguyên tử** → revalidate → `computeTotals()` tính lại số dư.
- **Luồng đọc công khai:** `app/f/[token]` → `resolveFundByToken` → `buildTokenView` **lược bỏ field nhạy cảm ở server** → render.

### C2. "Vì sao chọn stack? Giao tiếp & lưu dữ liệu ra sao?"
- **Next.js** (Server Components/Actions) vì app "đọc nhiều" (JS 132–200KB). **Supabase** gói sẵn Postgres + **RLS** + Auth + Storage; RLS là lớp bảo mật then chốt.
- **Giao tiếp:** trình duyệt ↔ Next (Server Actions/HTTP) ↔ adapter Supabase (service_role phía server) ↔ Postgres. Phiên qua cookie (@supabase/ssr), làm mới trong `proxy.ts`. Ảnh ở Storage **riêng tư**, truy cập qua **signed URL** hết hạn ngắn. Webhook → `api/bank-webhook` → use-case đối soát.

### C3. "Kế hoạch, quản lý thay đổi & rủi ro — thiết lập thế nào? Minh họa bằng hồ sơ thật"
- **Phân rã & ước lượng:** 32 task/7 pha, kích cỡ S/M/L ([`../tasks/todo.md`](../tasks/todo.md)). **Theo dõi:** bảng mốc + commit ([`PLAN.md`](PLAN.md)).
- **Quản lý thay đổi:** mỗi thay đổi phạm vi kèm commit — VietQR (`559ba42`), bỏ email (`026d9ce`), hoãn định kỳ (`9137864`), pivot đối soát (`3b629c3`).
- **Rủi ro:** sổ 7 rủi ro ([`RISKS.md`](RISKS.md)); R1 (RLS) đã kiểm anon → *permission denied*; R7 (dữ liệu lớn) **đã xử lý** bằng `listAllByFund` + stress test, còn load-test cloud.

### C4. "Kiểm chứng chất lượng thế nào? Hạn chế còn lại?"
- **Kiểm chứng:** quality gate mỗi commit (typecheck/lint/test/build); test-first; **contract test chung** 2 adapter; E2E Playwright; axe-core; và công cụ thật (quét QR, curl webhook, anon SQL). Số liệu: 124 test (gồm stress AT-N2) + 3 E2E xanh, axe 0 lỗi nặng, JS<250KB.
- **Hạn chế:** chưa deploy thật → chưa đo Lighthouse mobile & AT-N7 (Zalo); AT-N2 đã stress-test in-memory, chưa load-test cloud; webhook còn mô phỏng.

---

### Câu hỏi "bẫy" nên lường trước
- *"Số dư chỉnh tay được không?"* → Không. Không lưu số dư; luôn tính. Không API xóa; chỉ hủy kèm lý do vào nhật ký.
- *"Ẩn tên link công khai là giấu bằng CSS?"* → Không. Lược bỏ ở **server** (`buildTokenView`); kiểm bằng HTML thô trong E2E.
- *"App giữ tiền của lớp không?"* → Không. Tiền vào thẳng TK thủ quỹ qua VietQR; app chỉ là sổ cái.
- *"Webhook ghi nhầm/không chắc?"* → Ca không khớp không đoán bừa mà vào **hàng chờ** cho thủ quỹ duyệt.
