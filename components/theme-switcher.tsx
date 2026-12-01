"use client";

import { useState, useRef, useEffect } from "react";
import { Palette } from "lucide-react";
import { THEMES, type Theme, type UiStyle } from "@/lib/use-theme";
import { cn } from "@/lib/utils";

const MODERN_THEME_META: Record<Theme, { label: string; colors: [string, string, string] }> = {
  sunflower: {
    label: "薄荷珊瑚",
    colors: ["#edf4f0", "#e86f4c", "#1c2623"],
  },
  peach: {
    label: "暖桃午后",
    colors: ["#fcece4", "#ea714d", "#231e1d"],
  },
  ocean: {
    label: "静夜苔藓",
    colors: ["#1b2421", "#eb8464", "#24332e"],
  },
};

const CLASSIC_THEME_META: Record<Theme, { label: string; colors: [string, string, string] }> = {
  sunflower: {
    label: "向日葵",
    colors: ["#fde047", "#60a5fa", "#f87171"],
  },
  ocean: {
    label: "深海",
    colors: ["#22d3ee", "#232946", "#b8c1ec"],
  },
  peach: {
    label: "蜜桃",
    colors: ["#fec7d7", "#fffffe", "#a786df"],
  },
};

export function ThemeSwitcher({
  theme,
  setTheme,
  uiStyle = "modern",
  variant = "dropdown",
}: {
  theme: Theme;
  setTheme: (t: Theme) => void;
  uiStyle?: UiStyle;
  variant?: "dropdown" | "inline";
}) {
  const themeMeta = uiStyle === "classic" ? CLASSIC_THEME_META : MODERN_THEME_META;
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (variant === "inline") {
    return (
      <div className="grid grid-cols-3 gap-2">
        {THEMES.map((t) => {
          const meta = themeMeta[t];
          const isActive = t === theme;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={isActive}
              onClick={() => setTheme(t)}
              className="classic-segmented flex h-11 items-center justify-center gap-2 rounded-xl px-2.5 transition-[background-color,border-color,color,transform] duration-150 hover:brightness-98 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderWidth: "1.5px",
                borderStyle: "solid",
                borderColor: isActive ? "var(--settings-selected-border)" : "transparent",
                backgroundColor: isActive ? "var(--settings-selected-bg)" : "var(--settings-option-bg)",
                color: isActive ? "var(--settings-selected-text)" : "var(--settings-option-text)",
              }}
              title={meta.label}
            >
              <span className="flex -space-x-1" aria-hidden="true">
                {meta.colors.slice(0, 2).map((color, index) => (
                  <span
                    key={index}
                    className="h-3.5 w-3.5 rounded-full border"
                    style={{ backgroundColor: color, borderColor: "var(--divider)" }}
                  />
                ))}
              </span>
              <span className="text-xs font-semibold whitespace-nowrap">
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="切换主题"
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-xl",
          "transition-[background-color,color,transform] duration-150 hover:brightness-95 active:scale-[0.97]",
          "focus-visible:outline-2 focus-visible:outline-offset-2",
        )}
        style={{
          backgroundColor: "var(--tool-bg)",
          color: "var(--tool-text)",
        }}
        title="切换主题"
      >
        <Palette className="h-5 w-5" aria-hidden="true" />
      </button>

      {open ? (
        <div
          className="absolute right-0 top-12 z-50 rounded-2xl border p-3"
          style={{
            borderColor: "var(--divider)",
            backgroundColor: "var(--surface-elevated)",
            boxShadow: "var(--shadow-modal)",
          }}
        >
          <p
            className="mb-2.5 px-1 text-xs font-semibold tracking-wide"
            style={{ color: "var(--header-subtitle)" }}
          >
            选择主题
          </p>
          <div className="flex gap-2">
            {THEMES.map((t) => {
              const meta = themeMeta[t];
              const isActive = t === theme;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setTheme(t);
                    setOpen(false);
                  }}
                  className="flex flex-col items-center gap-2 rounded-xl px-3 py-2.5 transition-[background-color,border-color,color,transform] duration-150 hover:brightness-98 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    borderWidth: "1.5px",
                    borderStyle: "solid",
                    borderColor: isActive ? "var(--settings-selected-border)" : "transparent",
                    backgroundColor: isActive ? "var(--settings-selected-bg)" : "var(--settings-option-bg)",
                    color: isActive ? "var(--settings-selected-text)" : "var(--settings-option-text)",
                  }}
                  title={meta.label}
                >
                  <span className="flex items-center gap-1" aria-hidden="true">
                    {meta.colors.map((c, i) => (
                      <span
                        key={i}
                        className="h-4 w-4 rounded-full border"
                        style={{
                          backgroundColor: c,
                          borderColor: "var(--divider)",
                        }}
                      />
                    ))}
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-semibold">
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
