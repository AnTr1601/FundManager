import { describe, it, expect } from "vitest";
import { createInMemoryPorts } from "@/adapters/in-memory/store";
import type { FundId } from "@/domain/types";

const FUND = "ffffffff-ffff-4fff-8fff-ffffffffffff" as FundId;

describe("in-memory storage.signedUrl", () => {
  it("trả data URL base64 từ Blob đã lưu để ảnh hiển thị được ngay", async () => {
    const ports = createInMemoryPorts();
    const bytes = new Blob([new Uint8Array([1, 2, 3, 4])], {
      type: "image/png",
    });
    const { storagePath, sizeBytes } = await ports.storage.put(
      FUND,
      bytes,
      "image/png",
    );
    expect(sizeBytes).toBe(4);

    const url = await ports.storage.signedUrl(storagePath);
    expect(url.startsWith("data:image/png;base64,")).toBe(true);
    // base64 của 4 byte [1,2,3,4]
    expect(url).toBe(`data:image/png;base64,${Buffer.from([1, 2, 3, 4]).toString("base64")}`);
  });

  it("đường dẫn không tồn tại → trả lại chính đường dẫn (không ném)", async () => {
    const ports = createInMemoryPorts();
    const url = await ports.storage.signedUrl("inmem://khong-ton-tai");
    expect(url).toBe("inmem://khong-ton-tai");
  });
});
