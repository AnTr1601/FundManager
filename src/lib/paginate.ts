/** Phân trang một mảng đã nằm trong bộ nhớ (danh sách đã lọc ở server). */
export interface PageSlice<T> {
  items: T[];
  page: number; // trang hiện tại (đã kẹp vào [1, totalPages])
  totalPages: number;
  totalItems: number;
  pageSize: number;
}

/**
 * Cắt `all` thành một trang `size` phần tử. `page` ngoài khoảng sẽ bị kẹp lại
 * (≥1, ≤ số trang); danh sách rỗng vẫn cho totalPages = 1 để UI đơn giản.
 */
export function pageSlice<T>(all: T[], page: number, size: number): PageSlice<T> {
  const pageSize = Math.max(1, Math.floor(size));
  const totalItems = all.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: all.slice(start, start + pageSize),
    page: safePage,
    totalPages,
    totalItems,
    pageSize,
  };
}
