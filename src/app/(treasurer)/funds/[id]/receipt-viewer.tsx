"use client";

import { useRef, useState } from "react";

/**
 * Hiển thị thumbnail ảnh chứng từ của một giao dịch; bấm để mở dialog xem toàn
 * màn hình (điều hướng nếu nhiều ảnh, đóng bằng nút/Escape). Nhận sẵn signed URL
 * (Supabase) hoặc data URL (in-memory) từ server — không tự gọi mạng.
 */
export function ReceiptViewer({ urls, label }: { urls: string[]; label: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);

  if (urls.length === 0) return null;

  function open(i: number) {
    setIndex(i);
    dialogRef.current?.showModal();
  }
  function close() {
    dialogRef.current?.close();
  }
  function step(delta: number) {
    setIndex((i) => (i + delta + urls.length) % urls.length);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {urls.map((u, i) => (
        <button
          key={i}
          type="button"
          onClick={() => open(i)}
          aria-label={`Xem ảnh chứng từ ${i + 1} của ${label}`}
          className="overflow-hidden rounded-md border border-border transition hover:border-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- URL động (signed/data), không biết trước để dùng next/image */}
          <img src={u} alt="" className="h-14 w-14 object-cover" />
        </button>
      ))}

      <dialog
        ref={dialogRef}
        aria-label={`Ảnh chứng từ của ${label}`}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
        className="m-auto max-h-[90vh] w-[min(92vw,900px)] rounded-2xl bg-surface p-4 text-foreground backdrop:bg-black/70"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- URL động (signed/data) */}
            <img
              src={urls[index]}
              alt={`Chứng từ ${index + 1}/${urls.length} của ${label}`}
              className="max-h-[75vh] max-w-full rounded-lg object-contain"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            {urls.length > 1 ? (
              <div className="flex items-center gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="btn btn-ghost btn-sm"
                >
                  ‹ Trước
                </button>
                <span className="tabular-nums text-muted-foreground">
                  {index + 1}/{urls.length}
                </span>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="btn btn-ghost btn-sm"
                >
                  Sau ›
                </button>
              </div>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={close}
              className="btn btn-primary btn-sm"
            >
              Đóng
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
