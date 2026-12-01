"use client";

import { useState } from "react";

/** Hiển thị đường dẫn chia sẻ + nút chép link đầy đủ (origin + path). */
export function CopyField({ path, label }: { path: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url =
      typeof window !== "undefined" ? window.location.origin + path : path;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-1">
      <span className="label mb-0">{label}</span>
      <div className="flex gap-2">
        <input
          readOnly
          value={path}
          onFocus={(e) => e.currentTarget.select()}
          className="input font-mono text-xs"
          aria-label={label}
        />
        <button
          type="button"
          onClick={copy}
          className="btn btn-ghost btn-sm whitespace-nowrap"
        >
          {copied ? "Đã chép" : "Chép link"}
        </button>
      </div>
    </div>
  );
}
