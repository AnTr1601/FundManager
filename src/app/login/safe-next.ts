/** Chỉ cho phép redirect nội bộ (tránh open-redirect qua query `next`). */
export function safeNext(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") ? value : "/funds";
}
