"use client";

import { useState, type ReactNode } from "react";

export interface TabDef {
  id: string;
  label: string;
  content: ReactNode;
  /** Số hiển thị trên nhãn tab (ẩn nếu 0/undefined). */
  badge?: number;
}

/**
 * Thu gọn trang thủ quỹ bằng tab. Mọi panel được render sẵn (server) và chỉ
 * ẩn/hiện bằng thuộc tính `hidden` — nhờ vậy form + server action + trạng thái
 * lọc được giữ nguyên khi chuyển tab.
 */
export function Tabs({ tabs }: { tabs: TabDef[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Khu vực quản trị quỹ"
        className="flex flex-wrap gap-1 rounded-xl bg-muted p-1"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              active === t.id
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
            {typeof t.badge === "number" && t.badge > 0 && (
              <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-brand-foreground">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          hidden={active !== t.id}
          className="space-y-6"
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}
