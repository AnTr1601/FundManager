import { describe, it, expect } from "vitest";
import { VIETNAM_BANKS } from "@/lib/banks";
import { buildVietQR } from "@/domain/vietqr";

describe("VIETNAM_BANKS", () => {
  it("mọi mã BIN đều gồm đúng 6 chữ số", () => {
    for (const b of VIETNAM_BANKS) {
      expect(b.bin, b.shortName).toMatch(/^\d{6}$/);
    }
  });

  it("không trùng mã BIN", () => {
    const bins = VIETNAM_BANKS.map((b) => b.bin);
    expect(new Set(bins).size).toBe(bins.length);
  });

  it("có tên gọi tắt và tên đầy đủ không rỗng", () => {
    for (const b of VIETNAM_BANKS) {
      expect(b.shortName.length).toBeGreaterThan(0);
      expect(b.name.length).toBeGreaterThan(0);
    }
  });

  it("mỗi mã BIN tạo được payload VietQR hợp lệ", () => {
    for (const b of VIETNAM_BANKS) {
      expect(() =>
        buildVietQR({ bankBin: b.bin, accountNumber: "0123456789" }),
      ).not.toThrow();
    }
  });
});
