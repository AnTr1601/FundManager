"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

/** QR chung của quỹ: một mã cho mọi thành viên (nội dung chỉ có tiền tố). */
export function FundQR({
  content,
  payload,
}: {
  content: string;
  payload: string;
}) {
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      void QRCode.toCanvas(canvasRef.current, payload, { width: 232, margin: 1 });
    }
  }, [payload]);

  function download() {
    const url = canvasRef.current?.toDataURL("image/png");
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "vietqr-quy-chung.png";
    a.click();
  }

  async function copyContent() {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-wrap items-start gap-4">
      <canvas
        ref={canvasRef}
        className="rounded-lg bg-white p-2"
        aria-label="Mã QR chung của quỹ"
      />
      <div className="space-y-2 text-sm">
        <p>
          Số tiền: <span className="font-semibold">Người đóng tự nhập</span>
        </p>
        <p>
          Nội dung:{" "}
          {content ? (
            <span className="font-mono font-medium">{content}</span>
          ) : (
            <span className="text-muted-foreground">
              (chưa đặt tiền tố — nên đặt để hệ thống nhận ra giao dịch của quỹ)
            </span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          Mọi người dùng chung mã này. Vì nội dung không có tên, các khoản này sẽ
          vào mục “Chờ đối soát” để bạn gán người đóng.
        </p>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={download} className="btn btn-ghost btn-sm">
            Lưu ảnh QR
          </button>
          <button
            type="button"
            onClick={copyContent}
            disabled={!content}
            className="btn btn-ghost btn-sm disabled:opacity-50"
          >
            {copied ? "Đã sao chép" : "Sao chép nội dung"}
          </button>
        </div>
      </div>
    </div>
  );
}
