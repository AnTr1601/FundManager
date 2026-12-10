# PLAN — Kế hoạch, backlog & theo dõi tiến độ

> Kế hoạch gốc & quyết định kiến trúc: [`../tasks/plan.md`](../tasks/plan.md).
> Backlog 32 task + tiêu chí nghiệm thu từng task: [`../tasks/todo.md`](../tasks/todo.md).
> Lịch sử đầy đủ xem Git. File này là bảng theo dõi tiến độ thực tế so với kế hoạch.

## 1. Chiến lược

Kiến trúc **ports & adapters**: chạy **adapter in-memory trước** (làm UI + logic, test ngay), **ghép Supabase sau** chỉ bằng đổi biến `DATA_BACKEND` — không sửa UI/logic. Lớp miền thuần phát triển **test-first (TDD)**. Cắt lát dọc: mỗi task để hệ thống ở trạng thái chạy được; có **điểm dừng** sau mỗi pha để rà soát.

## 2. WBS / Backlog (32 task, 7 pha)

| Pha | Task | Lát giá trị |
|---|---|---|
| 0. Nền móng | T1 scaffold · T2 vitest · T3 types+format | hạ tầng + test |
| 1. Lõi miền | T4 balance · T5 payment-status · T6 txn-rules · T7 ports · T8 in-memory+seed · T9 contract test | lõi có test |
| 2. UI thủ quỹ | T10 dev-auth · T11 quỹ · T12 thành viên · T13 thu · T14 chi · T15 VietQR domain · T16 VietQR UI · T17 sửa/hủy+nhật ký | ghi chép |
| 3. Trang xem | T18 link · T19 tổng quan · T20 đã/chưa đóng · T21 danh sách · T22 nhật ký · T23 projection công khai | minh bạch |
| 4. Should | T24 biểu đồ · T25 lọc/tìm | hoàn thiện |
| 5. Supabase | T26 migration+RLS+trigger · T27 adapter · T28 Google OAuth · T29 storage | ghép thật |
| 6. Phát hành | T30 E2E · T31 perf/a11y · T32 deploy+README+privacy | ship |

**Thay đổi phạm vi giữa kỳ (có ghi commit):**
- Bổ sung **VietQR Mức 1** vào MVP, hoãn tự-động-khớp lúc đầu (commit `559ba42`, 21/11).
- Bỏ đăng nhập email/magic link, **chỉ Google** (`026d9ce`, 26/11).
- Hoãn **đóng tiền định kỳ** sang bản sau (`9137864`, 26/11).
- **Pivot đối soát tự động** (webhook ngân hàng tự ghi thu) — nâng từ "giai đoạn sau" thành hạng mục chính (29–30/11), xem [`RISKS.md`](RISKS.md).

## 3. Ước lượng & lịch

Khung học phần; một người thực hiện. Ước lượng theo kích cỡ tương đối (S/M/L) trong [`../tasks/todo.md`](../tasks/todo.md). Lịch thực tế: **21/11 → 03/12/2026** (phần code), chia 2 giai đoạn:

- **GĐ A (21–26/11):** tài liệu ý tưởng → user story → phân tích yêu cầu → thiết kế hệ thống → kế hoạch; rồi Pha 0–1 (nền móng + lõi miền test-first).
- **GĐ B (27/11–03/12):** Pha 2–6 (UI thủ quỹ, VietQR, trang token, đối soát tự động, ghép Supabase, OAuth, storage, E2E, perf/a11y, chuẩn bị deploy).

## 4. Bảng mốc (kế hoạch vs thực tế)

| Ngày | Mục tiêu / thay đổi | Commit | Kiểm chứng | Quyết định tiếp |
|---|---|---|---|---|
| 21/11 | Ý tưởng, user story, phân tích yêu cầu | `d0b4726` `40a6b00` | Đạt (tài liệu) | Chốt MVP + VietQR |
| 26/11 | Thiết kế hệ thống + kế hoạch 32 task | `c009c9f` `6fde411` | Đạt | Bắt đầu code |
| 26/11 | Pha 0 nền móng (scaffold, vitest, types) | `cc59761`→`4a22292` | Build + 10 test xanh | Vào lõi miền |
| 26/11 | Pha 1 lõi miền TDD (balance/status/rules/ports) | `edf1deb`→`ae7dce9` | Test đỏ→xanh | Dựng adapter |
| 27/11 | T8–T9 adapter in-memory + contract test | `f6c3637` | Contract test xanh | Vào UI |
| 28/11 | Pha 2 UI thủ quỹ: thu/chi, VietQR, sửa/hủy+nhật ký | `570dfa6` `443e100` | VietQR quét được (app NH thật) | Trang token |
| 29–30/11 | Đối soát tự động (webhook → tự ghi thu) | `3b629c3` `bc6f0a5` | Verify qua curl: khớp/trùng/chờ | Trang token |
| 01/12 | Pha 3 trang token + chống rò rỉ; Pha 4 biểu đồ/lọc | `7742831` `de388a6` `b543f00` | Test rò rỉ đạt; 109 test | Ghép Supabase |
| 01–02/12 | Pha 5: migration+RLS+trigger, adapter Supabase, OAuth, storage | `48cc039` `02e53b6` `35cf6bc` | Contract test Supabase 8/8; RLS chặn đúng | Phát hành |
| 03/12 | T30 E2E Playwright | `afd3476` | 3 E2E xanh | Perf/a11y |
| 03/12 | T31 perf/a11y | `74c51c4` | axe 0 lỗi nặng; JS<250KB | Deploy |
| 03/12 | T32 chuẩn bị deploy + README + privacy | `37753aa` | Build prod xanh | Chờ deploy Vercel |

## 5. Trạng thái hiện tại

- **Code: hoàn tất T1–T32.** Chạy thật trên Supabase cloud.
- **AT-N2 đã xử lý** (stress test in-memory 2000 giao dịch: totals đúng, <10ms); còn load-test trên Supabase cloud.
- **Chưa xong (cần môi trường/thao tác người dùng):** deploy Vercel thật; Lighthouse mobile throttle thật; load-test AT-N2 trên cloud. Xem [`RELEASE.md`](RELEASE.md).

## 6. Cách tự tổ chức công việc (dự án cá nhân)

- **Lập kế hoạch trước, cắt lát dọc:** chốt yêu cầu & thiết kế trước khi code; mỗi task là một lát chạy được, có tiêu chí nghiệm thu ghi sẵn trong `todo.md`.
- **Điểm dừng rà soát:** sau mỗi pha dừng lại tự kiểm so với tiêu chí, rồi mới đi tiếp.
- **Phản hồi:** tự đối chiếu với tiêu chí nghiệm thu (AT-xx); kiểm chứng VietQR bằng app ngân hàng thật; kiểm chứng RLS/webhook bằng lệnh thật (curl, Supabase SQL editor) thay vì chỉ tin UI.
