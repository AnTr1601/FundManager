import { describe, it, expect } from "vitest";
import { pageSlice } from "@/lib/paginate";

const items = Array.from({ length: 45 }, (_, i) => i + 1); // 1..45

describe("pageSlice", () => {
  it("cắt đúng 20 phần tử cho trang đầu", () => {
    const r = pageSlice(items, 1, 20);
    expect(r.items).toHaveLength(20);
    expect(r.items[0]).toBe(1);
    expect(r.items.at(-1)).toBe(20);
    expect(r.page).toBe(1);
    expect(r.totalPages).toBe(3);
    expect(r.totalItems).toBe(45);
  });

  it("trang cuối chỉ chứa phần dư", () => {
    const r = pageSlice(items, 3, 20);
    expect(r.items).toEqual([41, 42, 43, 44, 45]);
    expect(r.page).toBe(3);
  });

  it("kẹp trang vượt khoảng về trang cuối", () => {
    expect(pageSlice(items, 99, 20).page).toBe(3);
  });

  it("kẹp trang < 1 về trang đầu", () => {
    expect(pageSlice(items, 0, 20).page).toBe(1);
    expect(pageSlice(items, -5, 20).page).toBe(1);
  });

  it("NaN trang → trang 1", () => {
    expect(pageSlice(items, Number.NaN, 20).page).toBe(1);
  });

  it("danh sách rỗng vẫn cho totalPages = 1", () => {
    const r = pageSlice([], 1, 20);
    expect(r.items).toEqual([]);
    expect(r.totalPages).toBe(1);
    expect(r.totalItems).toBe(0);
  });
});
