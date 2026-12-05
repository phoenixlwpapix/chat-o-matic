"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { buildParagraphFollowUp } from "@/lib/paragraph-follow-up";
import { useReplyFollowUp } from "@/components/reply-follow-up";

export function ParagraphFollowUp({ quote, onFollowUp, children }: { quote: string; onFollowUp?: (prompt: string) => void; children: ReactNode }) {
  const [custom, setCustom] = useState(false);
  const [question, setQuestion] = useState("");
  const panelId = useId();
  const questionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const scope = useReplyFollowUp();
  const register = scope?.register;
  const enabled = Boolean(scope && onFollowUp && quote.trim());
  useEffect(() => enabled ? register?.(panelId) : undefined, [enabled, register, panelId]);
  const open = Boolean(scope && scope.activeId === panelId);
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [open]);
  if (!scope || !onFollowUp || !quote.trim()) {
    return <p className="my-2 first:mt-0 last:mb-0">{children}</p>;
  }
  const close = (restoreFocus = false) => scope.close(restoreFocus);
  const select = () => scope.select(panelId);
  const buttonClass =
    "min-h-8 rounded-full bg-[var(--fb-inactive-bg)] px-3 py-1 text-xs font-medium text-[var(--fb-inactive-text)] transition-[background-color,color,opacity,transform] duration-150 hover:opacity-85 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="paragraph-follow-up relative my-2 rounded-xl first:mt-0 last:mb-0" data-follow-up-selected={open || undefined}>
      <div
        className={
          open
            ? "relative rounded-xl bg-[var(--accent-soft)] text-[var(--settings-selected-text)]"
            : scope.selecting
              ? "relative rounded-xl bg-[var(--surface-subtle)] transition-[background-color,box-shadow] duration-150 hover:bg-[var(--accent-soft)] focus-within:bg-[var(--accent-soft)]"
              : "relative"
        }
        style={
          open
            ? { boxShadow: "0 0 0 4px var(--accent-soft), 0 0 0 5px var(--composer-ring)" }
            : scope.selecting
              ? { boxShadow: "0 0 0 4px var(--surface-subtle)" }
              : undefined
        }
      >
        <p className="!my-0">{children}</p>
        {scope.selecting && !open ? (
          <button
            type="button"
            aria-label={`选择段落：${quote.slice(0, 60)}`}
            onClick={select}
            className="absolute -inset-1 z-10 cursor-pointer rounded-xl bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        ) : null}
      </div>
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          className="not-prose mt-3 space-y-3 rounded-2xl border border-[var(--divider)] bg-[var(--surface-elevated)] p-4"
          style={{ boxShadow: "var(--shadow-soft)" }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close(true);
            }
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--header-text)]">针对这段追问</span>
            <button
              type="button"
              aria-label="关闭段落追问"
              onClick={() => close(true)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--fb-inactive-text)] transition-[background-color,color] duration-150 hover:bg-[var(--sidebar-hover)] hover:text-[var(--header-text)] focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={() => { close(); onFollowUp(buildParagraphFollowUp(quote, "simplify")); }}>没看懂</button>
            <button type="button" className={buttonClass} onClick={() => { close(); onFollowUp(buildParagraphFollowUp(quote, "example")); }}>举个例子</button>
            {/[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(quote) ? (
              <button type="button" className={buttonClass} onClick={() => { close(); onFollowUp(buildParagraphFollowUp(quote, "sentence")); }}>拆解句子</button>
            ) : null}
            <button type="button" className={buttonClass} onClick={() => setCustom(true)}>我有疑问</button>
          </div>
          {custom ? (
            <form
              className="space-y-2.5"
              onSubmit={(event) => {
                event.preventDefault();
                if (!question.trim()) return;
                onFollowUp(buildParagraphFollowUp(quote, "question", question));
                close();
                setQuestion("");
                setCustom(false);
              }}
            >
              <label htmlFor={questionId} className="block text-xs font-medium text-[var(--header-subtitle)]">
                这段哪里有疑问？
              </label>
              <textarea
                id={questionId}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={600}
                rows={2}
                className="block w-full resize-y rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-base text-[var(--input-text)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--composer-ring)]"
              />
              <button
                type="submit"
                disabled={!question.trim()}
                className="inline-flex min-h-8 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-text)] transition-[background-color,opacity,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                带上原文提问
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
