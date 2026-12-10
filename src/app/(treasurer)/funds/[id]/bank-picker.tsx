"use client";

import { useMemo, useRef, useState } from "react";
import { bankLogoUrl, type BankOption } from "@/lib/banks";
import { foldText } from "@/domain/text";

/** Logo ngân hàng từ CDN VietQR; tải lỗi → hiện chữ viết tắt trên nền nhạt. */
function BankLogo({ bank }: { bank: BankOption }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden
        className="grid h-8 w-12 shrink-0 place-items-center rounded bg-muted text-[10px] font-bold text-muted-foreground"
      >
        {bank.shortName.slice(0, 4).toUpperCase()}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- logo từ CDN VietQR, URL động theo mã ngân hàng
    <img
      src={bankLogoUrl(bank.code)}
      alt=""
      width={48}
      height={32}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-8 w-12 shrink-0 rounded object-contain"
    />
  );
}

export function BankPicker({
  banks,
  defaultBin,
}: {
  banks: readonly BankOption[];
  defaultBin: string;
}) {
  const [bin, setBin] = useState(defaultBin);
  const [query, setQuery] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const selected = banks.find((b) => b.bin === bin);

  const filtered = useMemo(() => {
    const q = foldText(query.trim());
    if (!q) return banks;
    return banks.filter(
      (b) =>
        foldText(b.shortName).includes(q) ||
        foldText(b.name).includes(q) ||
        b.bin.includes(q),
    );
  }, [banks, query]);

  function open() {
    setQuery("");
    dialogRef.current?.showModal();
  }
  function close() {
    dialogRef.current?.close();
  }
  function choose(b: BankOption) {
    setBin(b.bin);
    close();
  }

  return (
    <>
      {/* Giá trị thực gửi lên server action vẫn là mã BIN. */}
      <input type="hidden" name="bankBin" value={bin} />

      <button
        type="button"
        onClick={open}
        className="input flex w-full items-center gap-3 text-left"
        aria-haspopup="dialog"
      >
        {selected ? (
          <>
            <BankLogo bank={selected} />
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium">{selected.shortName}</span>{" "}
              <span className="text-muted-foreground">— {selected.name}</span>
            </span>
          </>
        ) : bin ? (
          <span className="flex-1">Mã BIN {bin} (đã lưu)</span>
        ) : (
          <span className="flex-1 text-muted-foreground">
            — Chọn ngân hàng —
          </span>
        )}
        <span aria-hidden className="text-muted-foreground">
          ▾
        </span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Chọn ngân hàng"
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
        className="m-auto w-[min(92vw,560px)] rounded-2xl bg-surface p-0 text-foreground backdrop:bg-black/60"
      >
        <div className="flex flex-col" style={{ maxHeight: "80vh" }}>
          <div className="flex items-center gap-2 border-b border-border p-4">
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                // Dialog nằm trong form — chặn Enter làm submit form ngoài.
                if (e.key === "Enter") e.preventDefault();
              }}
              placeholder="Tìm ngân hàng (tên hoặc mã BIN)…"
              aria-label="Tìm ngân hàng"
              className="input flex-1"
            />
            <button type="button" onClick={close} className="btn btn-ghost btn-sm">
              Đóng
            </button>
          </div>

          <ul className="overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                Không tìm thấy ngân hàng phù hợp.
              </li>
            ) : (
              filtered.map((b) => {
                const active = b.bin === bin;
                return (
                  <li key={b.bin}>
                    <button
                      type="button"
                      onClick={() => choose(b)}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-muted ${
                        active ? "bg-muted ring-1 ring-brand" : ""
                      }`}
                    >
                      <BankLogo bank={b} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {b.shortName}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {b.name}
                        </span>
                      </span>
                      {active && (
                        <span aria-hidden className="text-brand">
                          ✓
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </dialog>
    </>
  );
}
