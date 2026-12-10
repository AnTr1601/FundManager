import type { Vnd } from "@/domain/types";

/** Nhà cung cấp webhook ngân hàng được hỗ trợ. `generic` = payload tự mô tả. */
export type BankProvider = "sepay" | "casso" | "generic";

/**
 * Một giao dịch ngân hàng đến đã chuẩn hóa từ payload của nhà cung cấp — khớp
 * đúng tham số `ingestBankTransaction`. Một payload có thể sinh nhiều sự kiện
 * (Casso gom nhiều giao dịch trong một lần gọi).
 */
export interface ParsedBankEvent {
  externalRef: string; // định danh chống trùng, có tiền tố nhà cung cấp
  amount: Vnd; // VND nguyên dương (chỉ tiền VÀO)
  content: string; // nội dung chuyển khoản
  receivedAt?: Date; // thời điểm ngân hàng ghi nhận (nếu đọc được)
}
