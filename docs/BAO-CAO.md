# BÁO CÁO HỌC PHẦN — Quỹ Minh Bạch

**Ứng dụng web quản lý quỹ chung minh bạch cho lớp học / câu lạc bộ**

| | |
|---|---|
| Sinh viên | *(điền họ tên, MSSV)* |
| Học phần | Dự án học tập dựa trên dự án (Project-Based Learning) |
| Thời gian | Kế hoạch 4 tuần · thực hiện 21/11 – 03/12/2026 |
| Repo | *(điền URL GitHub)* · nhánh `develop` · bản chốt commit `37753aa` |
| Ngày báo cáo | 04/12/2026 |

> **Quy ước đọc báo cáo.** Mã nguồn đầy đủ nằm trong Git; báo cáo chỉ trích đoạn cần phân tích và dẫn đường dẫn (`đường/dẫn/tệp.ts`) hoặc mã commit. Mọi kết quả được ghi rõ là **Đạt** / **Chưa đạt** / **Chưa kiểm tra** để phân biệt thực tế với dự kiến. Hồ sơ chi tiết đi kèm: [`PROJECT.md`](PROJECT.md), [`PLAN.md`](PLAN.md), [`RISKS.md`](RISKS.md), [`TEST-REPORT.md`](TEST-REPORT.md), [`RELEASE.md`](RELEASE.md); kế hoạch & backlog gốc ở [`../tasks/plan.md`](../tasks/plan.md), [`../tasks/todo.md`](../tasks/todo.md).

---

## 1. Ý tưởng và mục tiêu

### 1.1. Bài toán

Quỹ chung của một lớp học hay câu lạc bộ thường do một **thủ quỹ** giữ và ghi chép bằng sổ tay hoặc bảng tính Excel. Mô hình này tồn tại ba điểm yếu cố hữu:

1. **Thiếu khả năng tự tra cứu.** Thành viên muốn biết "quỹ còn bao nhiêu", "tôi đã đóng chưa", "tháng trước chi những gì" đều phải hỏi thủ quỹ. Thông tin nằm trong một tệp mà chỉ một người giữ và một người có thể đọc hiểu.
2. **Không chống được sửa/xóa lặng lẽ.** Một dòng trong Excel có thể bị xóa hoặc sửa mà không để lại dấu vết. Khi phát sinh tranh cãi, không ai chứng minh được con số nào là gốc, con số nào đã bị chỉnh.
3. **Chứng từ rời rạc.** Ảnh chuyển khoản, hóa đơn mua đồ nằm rải rác trong thư viện ảnh điện thoại, trong Zalo, trong tin nhắn — không gắn chặt với từng khoản thu/chi tương ứng.

Hệ quả xã hội của ba điểm yếu trên là **xói mòn niềm tin**: nghi ngờ thủ quỹ dù họ trung thực, tranh cãi số liệu vào cuối kỳ, và tốn nhiều thời gian đối chiếu thủ công. Bài toán vì vậy không chỉ là "ghi chép tiền" mà là **thiết lập niềm tin bằng sự minh bạch có thể kiểm chứng**.

### 1.2. Ý tưởng giải pháp

Xây một web app (mobile-first) với ba cam kết:

- Thủ quỹ **ghi thu/chi trong vài giây**, kèm ảnh chứng từ, ngay trên điện thoại.
- Thành viên **tự xem** tình hình quỹ qua một **đường link** — không cài app, không tạo tài khoản.
- **Minh bạch là thuộc tính kỹ thuật, không phải lời hứa.** Không có chức năng xóa giao dịch; mọi sửa/hủy đều ghi vào một **nhật ký chỉ-thêm**; số dư luôn được **tính lại** từ danh sách giao dịch thay vì lưu sẵn (nên không tồn tại "ô số dư" để ai đó chỉnh tay).

Một quyết định phạm vi mấu chốt: **app không giữ và không chuyển tiền**. Thành viên chuyển khoản thẳng vào tài khoản ngân hàng của thủ quỹ (qua mã **VietQR** do app sinh). App chỉ đóng vai **sổ cái minh bạch** ghi lại dòng tiền. Nhờ đó tránh hoàn toàn các vấn đề giấy phép/pháp lý của dịch vụ trung gian thanh toán, và giữ hệ thống ở mức một dự án học phần khả thi.

### 1.3. Người dùng và bên liên quan

| Vai | Đặc điểm | Nhu cầu cốt lõi | Tần suất dùng |
|---|---|---|---|
| **Thủ quỹ** (người dùng chính) | HS/SV, không rành kỹ thuật, dùng điện thoại là chính | Ghi khoản chi < 30s; sinh QR đóng tiền; sửa/hủy có dấu vết; biết ai chưa đóng | Hằng ngày/tuần |
| **Thành viên** | Người đóng quỹ trong lớp/CLB | Tự xem số dư, biết mình đã/chưa đóng, xem chứng từ — **không đăng nhập** | Thỉnh thoảng |
| **Người ngoài** (phụ huynh, nhà tài trợ) | Không thuộc nhóm | Xem bản công khai để yên tâm, **ẩn danh tính** thành viên | Hiếm |

Persona, câu chuyện người dùng (user story) và mức ưu tiên (MoSCoW) được xác định ở giai đoạn phân tích yêu cầu; backlog triển khai tương ứng ở [`../tasks/todo.md`](../tasks/todo.md).

### 1.4. Mục tiêu và tiêu chí thành công

Tiêu chí thành công của MVP ([`MVP.md`](MVP.md) §9) được chọn sao cho **đo được** và phản ánh đúng ba điểm yếu đã nêu ở §1.1:

| Mục tiêu | Tiêu chí đo | Cách đo | Trạng thái |
|---|---|---|---|
| Ghi nhanh | Ghi một khoản chi < 30 giây | Bấm giờ thao tác trên điện thoại thật | Luồng đã tối ưu; **chưa đo người dùng thật** |
| Tự tra cứu | Thành viên xem được số dư mà không cần hỏi | Mở link trên thiết bị khác, không đăng nhập | **Đạt** (trang link thành viên/công khai) |
| Không mất dấu vết | Không giao dịch nào bị xóa mất dấu | Rà API + RLS + nhật ký | **Đạt** (không có API xóa + RLS cấm) |
| Dùng thật | Một lớp/CLB dùng liên tục ≥ 1 tháng | Theo dõi sau phát hành | Mục tiêu dài hạn — ngoài khung học phần |

### 1.5. Phạm vi

**Trong phạm vi (MVP):** tạo/quản lý quỹ; quản lý thành viên (dán hàng loạt); ghi thu/chi + chứng từ; VietQR; sửa/hủy + nhật ký; trang xem theo link thành viên/công khai; biểu đồ chi theo danh mục; lọc/tìm; **đối soát tự động** (webhook ngân hàng → tự ghi khoản thu); đăng nhập Google.

**Ngoài phạm vi (có lý do):**

| Hạng mục bị loại | Lý do | Dấu vết |
|---|---|---|
| Giữ/chuyển tiền | Tránh giấy phép trung gian thanh toán; tiền vào thẳng TK thủ quỹ | Nguyên tắc BR-11 |
| Đóng tiền định kỳ/nhiều kỳ | Giảm phức tạp MVP; mỗi quỹ = một đợt | commit `9137864` |
| Đa thủ quỹ / phân quyền phức tạp | Một chủ quỹ là đủ cho lớp/CLB | — |
| Gửi email/thông báo | App không gửi email → đơn giản & an toàn | commit `026d9ce` |

### 1.6. Ràng buộc

- **Mobile-first**: dùng chủ yếu trên điện thoại, kể cả trình duyệt nhúng trong Zalo (AT-N7).
- **Chi phí thấp**: chạy trên free tier (Supabase, Vercel) → ảnh hưởng lựa chọn kiến trúc & giới hạn (ví dụ dung lượng Storage).
- **Nguồn lực**: một người thực hiện trong khung thời gian học phần → cần cắt lát nhỏ, tự động hóa kiểm thử.
- **Ngôn ngữ**: giao diện tiếng Việt cho người dùng; mã nguồn và định danh tiếng Anh để nhất quán kỹ thuật.

---

## 2. Yêu cầu và kế hoạch

### 2.1. Luồng cốt lõi (happy path)

```
Thủ quỹ: đăng nhập Google → tạo quỹ → thêm thành viên → gắn tài khoản NH (hiện QR)
Thành viên: chuyển khoản theo nội dung QR
      → (A) webhook đối soát tự động ghi khoản thu   ─┐
      → (B) hoặc thủ quỹ ghi tay + ảnh chứng từ       ─┴→ số dư cập nhật
Thủ quỹ: ghi khoản chi + hóa đơn; sửa/hủy đều vào nhật ký
Chia sẻ: link thành viên (xem đủ) | link công khai (ẩn tên, chứng từ)
```

Luồng chi tiết kèm cơ chế chống rò rỉ được minh họa ở **Hình 2** (§3.2).

### 2.2. Yêu cầu chức năng

14 nhóm yêu cầu chức năng (FR) được rút ra từ phân tích yêu cầu. Tóm tắt:

| Mã | Chức năng | Ưu tiên |
|---|---|---|
| FR-01 | Xác thực thủ quỹ (Google OAuth) | Must |
| FR-02 | Tạo/sửa quỹ (tên, mô tả, mức đóng/người) | Must |
| FR-03 | Gắn tài khoản ngân hàng nhận tiền | Must |
| FR-04 | Thêm thành viên (dán danh sách hàng loạt) | Must |
| FR-05 | Sửa/ngưng/mở lại/xóa thành viên | Must |
| FR-06 | Trạng thái tham gia của thành viên | Should |
| FR-07 | Ghi khoản thu (chuyển khoản/tiền mặt) + ảnh | Must |
| FR-08 | Ghi khoản chi (danh mục, quy tắc ảnh, cảnh báo vượt số dư) | Must |
| FR-09 | **Không xóa — chỉ hủy** giao dịch kèm lý do | Must |
| FR-10 | Sinh **VietQR** đóng tiền theo từng thành viên | Must |
| FR-11 | **Nhật ký chỉ-thêm** mọi thay đổi | Must |
| FR-12 | Tính trạng thái đóng tiền (đủ/thiếu/chưa) | Must |
| FR-13 | Trang xem theo **link thành viên** | Must |
| FR-14 | Trang xem theo **link công khai** (ẩn danh tính) | Must |
| FR-19 | **Đối soát tự động** (webhook → tự ghi thu) | Should |
| FR-20 | Biểu đồ chi theo danh mục; lọc/tìm không dấu | Should |

### 2.3. Quy tắc nghiệp vụ (business rules) tiêu biểu

| Mã | Quy tắc | Hệ quả thiết kế |
|---|---|---|
| BR-02 | Số dư = tổng thu − tổng chi (giao dịch hiệu lực) | Chỉ một hàm `computeTotals()`, không lưu số dư |
| BR-04 | Nhật ký chỉ-thêm, không sửa/xóa | Trigger + RLS ở Supabase |
| BR-05/06/07 | Bất biến giao dịch (số tiền > 0, chuyển khoản phải có ảnh hoặc đánh dấu không-hóa-đơn, hủy cần lý do) | Kiểm trong `domain/transaction-rules.ts` (TDD) |
| BR-11 | App không giữ/chuyển tiền | VietQR trỏ thẳng TK thủ quỹ |

### 2.4. Tiêu chí chấp nhận (acceptance criteria)

Mỗi chức năng gắn với một hoặc nhiều ca chấp nhận (AT) đo được. Đây cũng là xương sống của bộ kiểm thử (xem §5 và [`TEST-REPORT.md`](TEST-REPORT.md)). Một số ca tiêu biểu:

| Ca | Nội dung | Kiểm bằng |
|---|---|---|
| AT-01 | Chưa đăng nhập → chuyển về `/login` | E2E + `proxy.ts` |
| AT-22 | Số dư tính đúng | unit `balance.test` |
| AT-23 | Trạng thái đóng (đủ/thiếu/chưa) đúng | unit `payment-status.test` |
| AT-26 | Link công khai **không chứa** tên/chứng từ (kể cả HTML thô) | unit + E2E |
| AT-27 | Thu hồi link → link cũ hết hiệu lực | E2E |
| AT-19/20 | anon không xóa giao dịch / không sửa nhật ký | Supabase SQL (anon) |
| AT-30/31 | Biểu đồ chi đúng; tìm không dấu | unit `charts-filter.test` |
| AT-N7 | Mở được trong Zalo | thủ công (chờ deploy) |
| AT-N9 | Tương phản đạt WCAG AA | axe-core (E2E) |
| AT-N2 | 200 TV/2000 giao dịch vẫn mượt & đúng | **Đạt (in-memory)** — stress test |

### 2.5. WBS / backlog & ước lượng

Backlog chia **32 task** qua **7 pha**. Mỗi task là một **lát cắt dọc** chạy được, có tiêu chí nghiệm thu riêng ([`../tasks/todo.md`](../tasks/todo.md)); sau mỗi pha có một **điểm dừng** để tự rà soát. Ước lượng theo **kích cỡ tương đối** (S/M/L) thay vì giờ tuyệt đối — phù hợp dự án một người, nơi thứ tự phụ thuộc quan trọng hơn cam kết giờ.

| Pha | Nội dung | Task | Kích cỡ gộp |
|---|---|---|---|
| 0 | Nền móng: scaffold, Vitest, kiểu miền + định dạng | T1–T3 | S×3 |
| 1 | Lõi miền (TDD) + ports + adapter in-memory + contract test | T4–T9 | S/M ×6 |
| 2 | UI thủ quỹ: dev-auth, quỹ, thành viên, thu, chi, VietQR, sửa/hủy+nhật ký | T10–T17 | M ×8 |
| 3 | Trang xem token: link, tổng quan, đã/chưa đóng, giao dịch, nhật ký, projection công khai | T18–T23 | S/M ×6 |
| 4 | Should: biểu đồ chi, lọc/tìm | T24–T25 | M ×2 |
| 5 | Ghép Supabase: migration+RLS+trigger, adapter, Google OAuth, storage | T26–T29 | L ×4 |
| 6 | Phát hành: E2E, perf/a11y, deploy+README+privacy | T30–T32 | M ×3 |

### 2.6. Lịch 4 tuần (kế hoạch) và phụ thuộc

Kế hoạch khung học phần là **4 tuần**. Bảng dưới là lịch *dự kiến*; **thực tế** đã nén lại còn ~2 tuần (21/11–03/12) — đối chiếu chi tiết ở §4.1.

| Tuần (kế hoạch) | Mục tiêu | Pha | Đầu ra |
|---|---|---|---|
| Tuần 1 | Ý tưởng → user story → phân tích yêu cầu → thiết kế hệ thống → kế hoạch | chuẩn bị + Pha 0 | Tài liệu 01–04, backlog 32 task |
| Tuần 2 | Lõi miền test-first + adapter in-memory + bắt đầu UI thủ quỹ | Pha 1–2 | Logic có test; ghi thu/chi chạy |
| Tuần 3 | VietQR, sửa/hủy, trang xem token, biểu đồ/lọc | Pha 2–4 | Minh bạch công khai + Should |
| Tuần 4 | Ghép Supabase, OAuth, storage; E2E, perf/a11y, deploy | Pha 5–6 | Chạy thật + phát hành |

**Phụ thuộc chính (điều phối thứ tự):**

- T7 (chốt **ports**) chặn T8/T9 và mọi adapter → đổi port là việc "hỏi trước".
- T15 (VietQR domain thuần) trước T16 (UI QR).
- T26/T27 (migration + adapter Supabase) trước T28/T29 (OAuth + storage).
- T30 (E2E) trước T31 (perf/a11y) trước T32 (deploy).

---

## 3. Thiết kế và công nghệ

### 3.1. Kiến trúc: Ports & Adapters

Quyết định kiến trúc trung tâm là **ports & adapters** (hexagonal). Hệ thống chia ba vòng (xem Hình 1):

![Hình 1. Kiến trúc Ports & Adapters](images/kien-truc-ports-adapters.png)

Trách nhiệm từng tầng:

| Tầng | Thư mục | Trách nhiệm | Phụ thuộc |
|---|---|---|---|
| Lõi | `domain/` | Hàm **thuần**: số dư, trạng thái đóng, bất biến giao dịch, VietQR+CRC, khớp đối soát, bỏ dấu tiếng Việt | Không phụ thuộc gì |
| Ranh giới | `ports/` | **Interface** mô tả *điều cần* (lưu quỹ/giao dịch/nhật ký, auth, storage, đối soát) | Chỉ kiểu miền |
| Ứng dụng | `application/` | Use-case ghép domain + ports (`funds`, `transactions`, `reconciliation`, `public-view`, `charts`, `guard`) | domain + ports |
| Khung | `app/` | UI, Server Actions, API route, `proxy` (auth) | application |
| Hạ tầng | `adapters/in-memory`, `adapters/supabase` | **Hiện thực** port | ports |

`lib/container.ts` là **composition root** chọn adapter theo biến `DATA_BACKEND`.

**Vì sao chọn cách này.** Nó cho phép xây toàn bộ UI + logic + test **trước khi** có cơ sở dữ liệu thật, rồi "cắm" Supabase vào sau **chỉ bằng đổi một biến môi trường**, không sửa một dòng UI/logic. Đây chính là điều đã diễn ra: Pha 1–4 chạy hoàn toàn trên in-memory; Pha 5 ghép Supabase mà UI không đổi. Chi phí trả trước là định nghĩa port cẩn thận (T7) — rủi ro R4 đã lường ([`RISKS.md`](RISKS.md)).

Danh mục **port** (11 interface, `src/ports/`): `FundRepository`, `MemberRepository`, `TransactionRepository`, `AuditLogRepository`, `FundUnitOfWork`, `ReconciliationRepository`, `StoragePort`, `AuthPort`, `Clock`, `IdGenerator`, `TokenGenerator`. Việc tách `Clock`/`IdGenerator`/`TokenGenerator` thành port giúp **test tất định** (thời gian, id, token không ngẫu nhiên khi test).

### 3.2. Các bất biến minh bạch cưỡng chế bằng thiết kế

Thay vì "nhắc nhở không được xóa", minh bạch được **đóng cứng vào hình dạng API và cơ sở dữ liệu**:

| Bất biến | Cách cưỡng chế |
|---|---|
| Không xóa giao dịch | **Port không có hàm delete** — không có đường nào để xóa |
| Số dư không sửa được | Chỉ có `computeTotals()` **tính từ giao dịch**; không lưu trường "balance" |
| Mọi sửa/hủy để lại vết | Ghi giao dịch + nhật ký **nguyên tử** qua `FundUnitOfWork`; nhật ký **chỉ-thêm** |
| (Supabase) cưỡng chế ở DB | **Trigger SECURITY DEFINER** tự ghi `audit_logs`; **RLS** cấm UPDATE/DELETE nhật ký, cấm DELETE giao dịch |
| Link công khai không rò rỉ | **Projection ở server** (`buildTokenView`): field ẩn không rời máy chủ — không ẩn bằng CSS |

Hình 2 minh họa luồng ghi khoản thu (thủ công & qua webhook) và cơ chế chống rò rỉ ở link công khai.

![Hình 2. Luồng ghi khoản thu & chống rò rỉ ở link công khai](images/luong-du-lieu.png)

### 3.3. Thiết kế dữ liệu

Quan hệ giữa các bảng xem **Hình 3**.

![Hình 3. Sơ đồ quan hệ dữ liệu (ER) — 7 bảng](images/so-do-database.png)

**7 bảng** (DDL `supabase/migrations/0001_schema.sql`):

| Bảng | Vai trò | Cột chính |
|---|---|---|
| `funds` | Quỹ + token chia sẻ + TK ngân hàng | `owner_id`, `target_per_member`, `member_token`, `public_token`, `public_enabled`, `bank_*` |
| `members` | Thành viên của quỹ | `fund_id`, `name`, `is_active` |
| `transactions` | Giao dịch thu/chi | `type`, `amount`, `status`, `payment_method`, `category`, `source`, `external_ref` |
| `attachments` | Ảnh chứng từ (trỏ Storage) | `transaction_id`, `path` |
| `audit_logs` | Nhật ký chỉ-thêm | `transaction_id`, `action`, `created_at` |
| `pending_reconciliations` | Hàng chờ đối soát (CK chưa khớp) | `fund_id`, `amount`, `content`, `reason` |
| `processed_bank_refs` | Chống xử lý trùng webhook | `external_ref` (unique) |

Ghi chú thiết kế quan trọng: `owner_id` để kiểu `uuid` **không ràng buộc khóa ngoại** tới `auth.users` — để contract test chạy với uuid tùy ý; khi có OAuth, `auth.uid()` khớp `owner_id` trong policy RLS. Số tiền dùng số nguyên (đồng); khi đọc từ Postgres `bigint` có hàm ép an toàn `N()` kiểm ngưỡng (rủi ro R5).

### 3.4. Giao diện & API chính

- **UI thủ quỹ** `app/(treasurer)/funds/...`: dùng **Server Actions** cho form (tạo quỹ, thêm thành viên, ghi thu/chi, sửa/hủy, gắn TK, bật/tắt + xoay link) — không cần tự viết REST cho form.
- **Trang xem** `app/f/[token]`: server component, phân giải token → `buildTokenView` → render; đặt `robots: noindex`.
- **API webhook** `app/api/bank-webhook/route.ts`: nhận giao dịch ngân hàng (payload linh hoạt: `ref`/`id`, `amount`, `content`/`description`), xác thực header `x-webhook-secret`, gọi use-case đối soát.
- **Auth** `app/auth/callback`: đổi code OAuth lấy phiên; `src/proxy.ts` (quy ước Next 16) làm mới phiên + chặn khu thủ quỹ (AT-01).

### 3.5. Thuật toán đáng chú ý

- **VietQR** (`domain/vietqr.ts`): sinh chuỗi theo chuẩn **EMVCo/NAPAS** (các trường TLV: payload format, point-of-init, merchant account info chứa BIN + số TK, số tiền, mã quốc gia/tiền tệ, nội dung) rồi gắn **CRC-16/CCITT**. Là **hàm thuần** nên kiểm được bằng vector mẫu (TDD) và quét thử bằng app ngân hàng thật.
- **Đối soát** (`domain/reconciliation.ts` + `application/reconciliation.ts`): chuẩn hóa nội dung chuyển khoản (bỏ dấu, viết hoa) rồi so khớp với nội dung QR kỳ vọng của từng thành viên. **Lai 3C**: khớp chắc → tự ghi khoản thu (`source=bank`); mơ hồ/không khớp → đưa vào hàng chờ để thủ quỹ duyệt tay; trùng `external_ref` → bỏ qua (idempotent).

### 3.6. Lý do chọn stack & dịch vụ tích hợp

| Thành phần | Chọn | Lý do |
|---|---|---|
| Framework | **Next.js 16 App Router** | Server Components/Actions giảm JS client; render server hợp app "đọc nhiều" |
| Ngôn ngữ | **TypeScript strict** | Bắt lỗi sớm; mô tả hợp đồng port rõ ràng |
| CSS | **Tailwind 4** | Dựng UI nhanh, nhất quán; dễ giữ tương phản/responsive |
| Kiểm chứng dữ liệu | **Zod** | Kiểm đầu vào form/webhook tại ranh giới |
| Backend | **Supabase** | Postgres + **RLS** + Auth (Google) + Storage trong một free tier |
| QR | tự sinh EMVCo+CRC + `qrcode` vẽ | Không phụ thuộc dịch vụ ngoài; test-first được |
| Nén ảnh | `browser-image-compression` | Nén phía trình duyệt, tiết kiệm băng thông/Storage |
| Test | **Vitest** + **Playwright** + **axe-core** | Unit nhanh; E2E thật; a11y tự động |
| Hosting | **Vercel** | Khớp Next.js, free tier, deploy từ Git |

**Dịch vụ ngoài tích hợp:** Supabase (DB/Auth/Storage), Google Cloud OAuth (đăng nhập), và (lộ trình) dịch vụ webhook ngân hàng Casso/SePay cho đối soát thật.

---

## 4. Quá trình triển khai và quản lý

### 4.1. Kế hoạch so với thực tế (từng tuần)

Kế hoạch 4 tuần (§2.6) được **thực hiện nén trong ~2 tuần** nhờ (a) lớp miền test-first ít phải quay lại sửa, và (b) contract test giúp ghép Supabase nhanh. Lịch sử thật trên Git (`git log`, 21/11→03/12):

| Tuần thực tế | Việc đã làm | Pha | Commit tiêu biểu | Kiểm chứng |
|---|---|---|---|---|
| **T1: 21–27/11** | Ý tưởng, user story, phân tích yêu cầu, thiết kế hệ thống, kế hoạch 32 task; Pha 0 nền móng; Pha 1 lõi miền (TDD) + ports + adapter in-memory + contract test | chuẩn bị, 0, 1 | `d0b4726` `c009c9f` `6fde411` `cc59761`→`f6c3637` | Tài liệu; build + test xanh; contract xanh |
| **T2: 28/11–03/12** | Pha 2 UI thủ quỹ (thu/chi, VietQR, sửa/hủy+nhật ký); **đối soát tự động**; Pha 3 trang token + chống rò rỉ; Pha 4 biểu đồ/lọc; Pha 5 Supabase+OAuth+storage; Pha 6 E2E + perf/a11y + chuẩn bị deploy | 2–6 | `570dfa6` `443e100` `3b629c3` `de388a6` `b543f00` `02e53b6` `35cf6bc` `afd3476`→`37753aa` | VietQR quét được; webhook curl; 117 test; axe 0 lỗi; build prod |

### 4.2. Các mốc Git (bảng mốc)

Bảng mốc rút gọn (đầy đủ: [`PLAN.md`](PLAN.md) §4):

| Ngày | Việc | Commit | Kiểm chứng |
|---|---|---|---|
| 21/11 | Ý tưởng, user story, phân tích yêu cầu | `d0b4726` | Tài liệu |
| 26/11 | Thiết kế hệ thống + kế hoạch 32 task | `c009c9f` `6fde411` | Tài liệu |
| 26/11 | Pha 0–1 nền móng + lõi miền (TDD) | `cc59761`→`ae7dce9` | Build + test xanh |
| 27/11 | T8–T9 adapter in-memory + contract test | `f6c3637` | Contract xanh |
| 28/11 | Pha 2 UI, VietQR, sửa/hủy+nhật ký | `570dfa6` `443e100` | VietQR quét được |
| 29–30/11 | Đối soát tự động (webhook) | `3b629c3` `bc6f0a5` | curl: khớp/trùng/chờ |
| 01/12 | Pha 3+4: trang token, chống rò rỉ, biểu đồ, lọc | `de388a6` `b543f00` | Test rò rỉ đạt; 109 test |
| 01–02/12 | Pha 5: Supabase + OAuth + storage | `02e53b6` `35cf6bc` | Contract Supabase 8/8; RLS |
| 03/12 | Pha 6: E2E, perf/a11y, chuẩn bị deploy | `afd3476`→`37753aa` | 3 E2E; axe 0 lỗi; build prod |

Cách commit: theo **thay đổi có ý nghĩa** (khởi tạo, một chức năng, sửa lỗi, kiểm thử, cập nhật hồ sơ); thông điệp nêu việc đã làm (ví dụ `T4: Tính số dư computeTotals (TDD, BR-02/AT-22)`), không dùng "update" chung chung. Giai đoạn đầu có dùng **nhánh + Pull Request** (`develop`, `develop-foundation`; PR #1–#7) rồi hợp nhất — thể hiện quy trình, không phải một lần tải code cuối kỳ. Ngày commit là ngày thật, không sửa hồi tố.

### 4.3. Quản lý thay đổi

| Thay đổi | Khi nào | Commit | Lý do |
|---|---|---|---|
| Thêm VietQR Mức 1 vào MVP | 21/11 | `559ba42` | Tăng giá trị cho thủ quỹ với chi phí thấp |
| Chỉ đăng nhập Google, bỏ email | 26/11 | `026d9ce` | App không gửi email → đơn giản & an toàn |
| Hoãn đóng tiền định kỳ | 26/11 | `9137864` | Giảm phạm vi MVP |
| **Pivot đối soát tự động** | 29/11 | `3b629c3` | Giải trực tiếp "giới hạn của minh bạch" (app chỉ biết cái được nhập) |
| Tắt Cache Components/PPR | 03/12 | `74c51c4`+ | App toàn động (cookie); PPR ép prerender gây lỗi build prod |
| `middleware` → `proxy` | 03/12 | `37753aa` | Next 16 đổi quy ước; bỏ cảnh báo deprecation |

### 4.4. Quản lý rủi ro

Sổ rủi ro 7 mục với dấu hiệu + ứng phó + kết quả: [`RISKS.md`](RISKS.md). Tóm tắt:

| # | Rủi ro | Mức | Kết quả |
|---|---|---|---|
| R1 | Sai RLS làm lộ/sửa dữ liệu | Cao | **Đã kiểm:** anon *permission denied* (AT-19/20) |
| R2 | VietQR sai chuẩn | TB | **Đạt:** quét được app NH thật |
| R3 | Nhập > 30s | TB | Một phần: luồng tối ưu; chưa đo người thật |
| R4 | Port đổi giữa chừng | TB | **Đạt:** contract test bắt lệch |
| R5 | Lệch `number`↔`bigint` | Thấp | **Đạt:** contract Supabase |
| R6 | Lộ secret vào repo | Cao | **Đạt:** `.env.local` gitignore |
| R7 | Dữ liệu lớn (2000 giao dịch) | TB | **Đã xử lý (in-memory):** `listAllByFund` + stress test; Supabase chưa load-test cloud |

Hai rủi ro "Cao" được xử lý **chủ động từ đầu**: chống rò rỉ cưỡng chế ở tầng ứng dụng (projection) *trước cả khi* có DB; secret để ngoài repo.

### 4.5. Chất lượng & cấu hình

- **Quality gate mỗi commit tính năng:** `npm run typecheck` (strict, 0 lỗi) · `npm run lint` (0 lỗi/cảnh báo) · `npm test` xanh · `npm run build` thành công.
- **Test-first** cho lớp miền: viết ca đỏ trước, code cho xanh (commit T4–T6 là ví dụ).
- **Cấu hình & secret:** `.env.local` (gitignore) cho dev; biến môi trường đặt ở dashboard khi deploy; `.env.local.example` làm mẫu; 4 migration SQL quản lý bằng file có thứ tự (`0001`→`0004`).

### 4.6. Phản hồi & tự rà soát

Dự án cá nhân nên "phản hồi" đến từ **đối chiếu tiêu chí nghiệm thu** và **kiểm chứng bằng công cụ thật** tại mỗi điểm dừng, thay vì review nhóm: quét VietQR bằng app ngân hàng thật; bắn webhook bằng `curl`; kiểm RLS bằng anon key trong Supabase SQL editor; chạy axe-core cho a11y. Cách này bắt được các vấn đề mà việc "nhìn UI thấy chạy" bỏ sót — ví dụ build production fail vì PPR, hay tương phản màu dưới ngưỡng AA (phát hiện ở T31).

---

## 5. Sản phẩm và kiểm chứng

### 5.1. Luồng chạy trọn (end-to-end)

E2E `e2e/setup.spec.ts` chạy đúng luồng cốt lõi trên Chromium thật: **tạo quỹ → dán 3 thành viên → ghi khoản thu tiền mặt 50.000đ → số dư cập nhật đúng**. Luồng chia sẻ + chống rò rỉ ở `e2e/public-leak.spec.ts`; a11y + responsive ở `e2e/a11y.spec.ts`.

### 5.2. Chiến lược & kết quả kiểm thử

Kiểm thử theo mô hình kim tự tháp (chi tiết [`TEST-REPORT.md`](TEST-REPORT.md)):

| Tầng | Công cụ | Số file | Phạm vi |
|---|---|---|---|
| Unit (miền) | Vitest | 7 | Số dư, trạng thái đóng, bất biến, VietQR+CRC, khớp đối soát, định dạng |
| Use-case | Vitest | 11 | funds/members/income/expense/edit-void/token-view/public-view/charts-filter/reconciliation/vietqr-fund + auth |
| Contract | Vitest | 2 (+shared) | **Cùng bộ ca** cho cả 2 adapter |
| E2E | Playwright | 3 | Luồng thật trên trình duyệt |
| Stress (perf) | Vitest | 1 | AT-N2: 200 TV / 2000 giao dịch — totals đúng + <10ms |

Kết quả (lệnh thật):

```
npm test            → 20 file passed | 1 skipped · 115 test passed | 9 skipped (124)
                      (9 skipped = contract Supabase; nạp .env.local → 124/124)
npx playwright test → 3 passed
lint 0 lỗi · typecheck 0 lỗi · build prod thành công
```

### 5.3. Ca lỗi / quyền / dữ liệu (bằng chứng)

| Nhóm | Ca | Cách kiểm | Kết quả |
|---|---|---|---|
| Bất biến | AT-22 số dư, AT-23 trạng thái đóng | unit | **Đạt** |
| Bất biến | Không xóa giao dịch; nhật ký chỉ-thêm | `transaction-rules`, `edit-void` | **Đạt** |
| Quyền | AT-01 chặn chưa đăng nhập | E2E + `guard` | **Đạt** |
| Quyền (RLS) | AT-19 anon xóa giao dịch | Supabase SQL (anon) | **permission denied** |
| Quyền (RLS) | AT-20 anon sửa `audit_logs` | Supabase SQL (anon) | **permission denied** |
| Rò rỉ | AT-26 HTML công khai không chứa tên | unit + E2E (HTML thô) | **Đạt** |
| Rò rỉ | AT-27 thu hồi link | E2E | **Đạt** |
| Đối soát | khớp→ghi / trùng→bỏ / không khớp→chờ | curl webhook | **Đạt** |
| Dữ liệu | `number`↔`bigint` không lệch | contract Supabase | **Đạt** |

### 5.4. Hiệu năng & a11y (đo được vs chưa)

| Tiêu chí | Ngưỡng | Kết quả | Trạng thái |
|---|---|---|---|
| JS tải đầu | ≤ 250KB | 132–200KB gzip | **Đạt** |
| LCP | ≤ 2,5s | 100–124ms (localhost, chưa throttle) | **Đạt (tạm)** — chưa Lighthouse mobile thật |
| Tương phản / a11y | AA, a11y ≥ 90 | axe 0 lỗi nặng, 4 trang | **Đạt** |
| Responsive 360px | không cuộn ngang | đo `scrollWidth` | **Đạt** |
| AT-N2 tải lớn | 200 TV / 2000 giao dịch | stress test (in-memory) | **Đạt** — totals đúng, <10ms; Supabase chưa load-test cloud |
| AT-N7 Zalo | mở được trong Zalo | — | **Chưa kiểm** (chờ URL production) |

Ghi chú: ở T31 phát hiện & sửa một lỗi tương phản thật (token màu `--muted-foreground` dưới ngưỡng 4,5:1) — minh chứng kiểm chứng bằng công cụ tự động có giá trị.

### 5.5. Triển khai

- **Build production**: thành công; mọi route là dynamic (`ƒ`) — phù hợp app đọc cookie/động.
- **Chạy thật trên Supabase cloud**: app `/funds` HTTP 200; đăng nhập Google hoạt động; contract test chạy trên Postgres thật.
- **Deploy Vercel**: mã sẵn sàng, có runbook 5 bước ([`../README.md`](../README.md)); **chưa thực hiện** vì cần tài khoản Vercel.

### 5.6. Đánh giá & cơ hội nâng cấp

Sản phẩm đạt mục tiêu minh bạch cốt lõi và chạy thật end-to-end trên Supabase. Hạng mục nâng cấp đã nhận diện, xếp theo ưu tiên:

1. ✅ *(đã làm)* Bỏ cap `pageSize:1000` bằng `listAllByFund` + stress test AT-N2 (in-memory); còn load-test trên Supabase cloud + (tùy chọn) phân trang hiển thị cho quỹ cực lớn.
2. Ghép webhook ngân hàng thật (Casso/SePay) thay payload mô phỏng.
3. Xem ảnh chứng từ phóng to (đã có Storage thật ở T29).
4. Deploy + đo Lighthouse mobile + kiểm AT-N7 trên thiết bị thật.

---

## 6. Bàn giao và phần tự thực hiện

Hồ sơ bàn giao đầy đủ: [`RELEASE.md`](RELEASE.md).

### 6.1. Phiên bản chốt & cách chạy

- Nhánh `develop`, commit chốt `37753aa`; khuyến nghị gắn tag `v1.0.0-mvp`.
- Chạy nhanh (in-memory): `npm install && npm run dev` → `/login` → quỹ mẫu "Quỹ lớp 12A1" có sẵn.
- Chạy thật (Supabase): theo README (4 migration, bucket `receipts` private, Google provider, `.env.local`).
- Kiểm thử: `npm test`, `npx playwright test`.

### 6.2. Dữ liệu thử & bảo mật

Seed in-memory (`src/adapters/in-memory/seed.ts`) tạo một quỹ mẫu + thành viên + vài giao dịch (đủ dựng UI & thử VietQR). **Không có dữ liệu cá nhân thật** trong repo; secret giữ ở `.env.local` (gitignore).

### 6.3. Tính năng đạt / tồn đọng

- **Đạt:** toàn bộ chức năng MVP + đối soát tự động + chống rò rỉ + RLS + storage, chạy thật trên Supabase.
- **Tồn đọng:** deploy Vercel thật; Lighthouse mobile; load-test AT-N2 trên Supabase cloud (phần lõi đã xong); webhook ngân hàng thật.

### 6.4. Phần tự thực hiện & nguồn tái sử dụng

- **Tự làm:** toàn bộ tài liệu (ý tưởng→thiết kế), kiến trúc ports & adapters, lớp miền (TDD), 2 adapter, UI, VietQR (tự sinh EMVCo+CRC-16), đối soát tự động, projection chống rò rỉ, migration+RLS+trigger, bộ test unit/contract/E2E/a11y. **Không dùng template dự án dựng sẵn.**
- **Thư viện (dependency tiêu chuẩn):** Next.js, React, Tailwind, Zod, Vitest, Playwright, @supabase/supabase-js, @supabase/ssr, qrcode, browser-image-compression, @axe-core/playwright.
- **Công cụ AI:** dùng trợ lý lập trình (Claude Code) để soạn/định dạng tài liệu, sinh và khung mã theo đặc tả, viết test và rà soát lỗi. Mọi **quyết định** (kiến trúc, phạm vi, tiêu chí nghiệm thu) và mọi **kiểm chứng** (quét QR thật, curl webhook, kiểm RLS, chạy test) do người thực hiện chủ trì và xác nhận.

---

## 7. Kết luận và tài liệu tham khảo

### 7.1. Đối chiếu mục tiêu

| Mục tiêu đặt ra | Kết quả |
|---|---|
| Thành viên tự xem số dư | **Đạt** |
| Không giao dịch bị xóa mất dấu | **Đạt** (thiết kế + RLS cưỡng chế) |
| Ghi khoản chi < 30s | Luồng đã tối ưu; **chưa đo người dùng thật** |
| Minh bạch "ai cũng xem được" | **Đạt** (link công khai không rò rỉ) |

### 7.2. Hạn chế

- Chưa deploy production thật → chưa kiểm AT-N7 (Zalo) và Lighthouse mobile trên thiết bị thật.
- AT-N2 đã xử lý phần lõi (`listAllByFund` + stress test in-memory); chưa load-test >1000 giao dịch trên Supabase cloud thật.
- Webhook đối soát còn mô phỏng (chưa ghép Casso/SePay).

### 7.3. Bài học

- **Chốt ranh giới (port) sớm** trả cổ tức lớn: ghép Supabase gọn trong ~2 ngày vì adapter mới chỉ phải pass bộ contract test cũ.
- **Minh bạch phải cưỡng chế bằng thiết kế**, không bằng quy ước: bỏ hẳn API xóa + RLS + projection server mạnh hơn mọi "nhắc nhở".
- **Kiểm chứng bằng công cụ thật** (quét QR, curl, anon SQL, axe) bắt được lỗi mà "nhìn UI" bỏ sót.
- **Hiểu cấu hình framework trước khi bật:** Cache Components/PPR phù hợp app tĩnh, xung đột với app toàn-động (cookie) — đã gây lỗi build prod.

### 7.4. Hướng tiếp theo

Deploy Vercel + đo Lighthouse mobile; load-test AT-N2 trên cloud + (tùy chọn) phân trang hiển thị; ghép webhook ngân hàng thật; xem ảnh chứng từ phóng to; (xa hơn) đóng tiền định kỳ, đa thủ quỹ.

### 7.5. Tài liệu tham khảo (nguồn đã dùng)

- Hồ sơ dự án tự soạn (trong repo): [`PROJECT.md`](PROJECT.md), [`PLAN.md`](PLAN.md), [`RISKS.md`](RISKS.md), [`TEST-REPORT.md`](TEST-REPORT.md), [`RELEASE.md`](RELEASE.md), [`MVP.md`](MVP.md), [`../tasks/plan.md`](../tasks/plan.md), [`../tasks/todo.md`](../tasks/todo.md).
- Tài liệu chính thức: Next.js (App Router, Server Actions, proxy), Supabase (RLS, Auth, Storage, @supabase/ssr), Tailwind CSS, Zod, Vitest, Playwright, axe-core.
- Chuẩn kỹ thuật: EMVCo QR Code / tiêu chuẩn VietQR–NAPAS (định dạng chuỗi + CRC-16/CCITT); WCAG 2.1 AA (tương phản).
