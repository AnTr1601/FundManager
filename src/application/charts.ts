import type { ExpenseCategory, Transaction } from "@/domain/types";

export interface CategorySlice {
  category: ExpenseCategory;
  amount: number;
  percent: number; // theo tổng chi (làm tròn)
}

/**
 * Tổng chi theo danh mục (AT-30): chỉ khoản chi còn hiệu lực, giảm dần theo số tiền,
 * kèm % trên tổng chi. Bỏ giao dịch đã hủy.
 */
export function expenseByCategory(txns: Transaction[]): CategorySlice[] {
  const sums = new Map<ExpenseCategory, number>();
  let total = 0;
  for (const t of txns) {
    if (t.status !== "active" || t.type !== "expense" || !t.category) continue;
    sums.set(t.category, (sums.get(t.category) ?? 0) + t.amount);
    total += t.amount;
  }
  return [...sums.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      percent: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}
