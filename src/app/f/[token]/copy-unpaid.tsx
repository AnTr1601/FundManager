"use client";

import { useState } from "react";

/** Chép danh sách tên chưa đóng (đủ) vào clipboard (AT-24). */
export function CopyUnpaidButton({ names }: { names: string[] }) {
  const [copied, setCopied] = useState(false);
  if (names.length === 0) return null;

  async function copy() {
    await navigator.clipboard.writeText(names.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button type="button" onClick={copy} className="btn btn-ghost btn-sm">
      {copied ? "Đã chép" : `Chép danh sách chưa đóng (${names.length})`}
    </button>
  );
}
