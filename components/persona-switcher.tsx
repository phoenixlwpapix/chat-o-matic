"use client";

import { useCallback, useEffect, useRef } from "react";
import { Check, RefreshCw, Sparkles, X } from "lucide-react";
import { PERSONAS, type Persona } from "@/lib/personas";
import { cn } from "@/lib/utils";

interface PersonaSwitcherProps {
  open: boolean;
  personaId: string;
  hasActiveConversation: boolean;
  onOpenChange: (open: boolean) => void;
  onPersonaChange: (persona: Persona) => void;
}

export function PersonaSwitcher({
  open,
  personaId,
  hasActiveConversation,
  onOpenChange,
  onPersonaChange,
}: PersonaSwitcherProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const closeDialog = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusFrame = requestAnimationFrame(() => closeButtonRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDialog();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [closeDialog, open]);

  if (!open) return null;

  const selectPersona = (persona: Persona) => {
    if (persona.id !== personaId) onPersonaChange(persona);
    closeDialog();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="persona-switcher-title"
        className="classic-surface w-full max-w-[440px] overflow-hidden rounded-3xl border"
        style={{
          borderColor: "var(--divider)",
          backgroundColor: "var(--surface-elevated)",
          color: "var(--foreground)",
          boxShadow: "var(--shadow-modal)",
        }}
      >
        <header
          className="flex items-center justify-between border-b px-5 py-4"
          style={{
            borderColor: "var(--divider)",
            backgroundColor: "var(--surface-elevated)",
            color: "var(--foreground)",
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="grid h-9 w-9 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
              aria-hidden="true"
            >
              <RefreshCw className="h-4 w-4" />
            </span>
            <div>
              <h2 id="persona-switcher-title" className="text-base font-semibold leading-tight">
                快速切换人设
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--header-subtitle)" }}>
                {hasActiveConversation ? "点击即切换，当前对话自动保存并新建" : "选择即生效"}
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeDialog}
            className="grid h-8 w-8 place-items-center rounded-xl transition-[background-color,color] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: "var(--surface-subtle)",
              color: "var(--header-subtitle)",
            }}
            aria-label="关闭人设切换"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
          {PERSONAS.map((persona) => {
            const Icon = persona.icon;
            const isSelected = persona.id === personaId;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => selectPersona(persona)}
                aria-pressed={isSelected}
                className={cn(
                  "classic-prompt-card relative flex min-h-18 items-center gap-3 rounded-2xl px-3.5 py-3 text-left",
                  "transition-[transform,box-shadow,filter] duration-150 hover:-translate-y-0.5 hover:brightness-[0.98] active:scale-[0.98]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2",
                )}
                style={{
                  backgroundColor: `var(${persona.colorVar})`,
                  color: "var(--prompt-card-text)",
                  boxShadow: isSelected ? "inset 0 0 0 2px var(--accent)" : undefined,
                }}
              >
                <span
                  className="classic-prompt-icon grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--prompt-card-icon-bg)",
                    color: `var(${persona.colorVar}-icon)`,
                  }}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{persona.name}</span>
                  <span
                    className="mt-0.5 block truncate text-[11px]"
                    style={{ color: "var(--header-subtitle)" }}
                  >
                    {persona.subtitle}
                  </span>
                </span>
                {isSelected ? (
                  <span
                    className="absolute right-2.5 top-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-text)",
                    }}
                    aria-label="当前已选"
                  >
                    <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : null}
              </button>
            );
          })}
          <div
            className="flex min-h-18 items-center gap-3 rounded-2xl border border-dashed px-3.5 py-3"
            style={{
              borderColor: "var(--divider)",
              backgroundColor: "var(--surface-subtle)",
              color: "var(--header-subtitle)",
            }}
            aria-label="更多人设，敬请期待"
          >
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--surface-elevated)",
                color: "var(--header-subtitle)",
              }}
              aria-hidden="true"
            >
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                更多人设
              </span>
              <span className="mt-0.5 block text-[11px]">
                敬请期待
              </span>
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
