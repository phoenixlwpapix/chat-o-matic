"use client";

import { useId, useRef } from "react";
import { ArrowRight, Check, Compass } from "lucide-react";
import { buildStoryChoicePrompt, parseStoryChoices } from "@/lib/story-choices";

export interface StoryChoiceControls {
  disabled: boolean;
  reply?: string;
  onChoose?: (prompt: string) => void;
}

export function ChatStoryChoices({ raw, pending, ...controls }: StoryChoiceControls & { raw: string; pending: boolean }) {
  const choices = pending ? null : parseStoryChoices(raw);
  if (!choices) return <div role="status" className="not-prose my-4 w-full max-w-[780px] rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] p-4 text-sm text-[var(--header-subtitle)]">{pending ? "正在准备行动选项…" : "行动选项暂时无法显示，可以直接输入你想采取的行动。"}</div>;
  return <StoryChoiceCard key={raw} choices={choices} {...controls} />;
}

function StoryChoiceCard({ choices, disabled, reply, onChoose }: StoryChoiceControls & { choices: NonNullable<ReturnType<typeof parseStoryChoices>> }) {
  const titleId = useId();
  const sent = useRef(false);
  const selected = choices.options.find((option) => buildStoryChoicePrompt(option) === reply);
  return <section aria-labelledby={titleId} className="classic-surface not-prose my-4 w-full min-w-0 max-w-[780px] overflow-hidden rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)]" style={{ boxShadow: "0 2px 10px -4px rgba(var(--shadow-color), 0.06)" }}>
    <header className="flex items-center justify-between gap-2 border-b border-[var(--divider)] px-4 py-3">
      <span className="inline-flex items-center gap-2 text-sm font-semibold"><Compass aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)]" />下一步行动</span>
      <span className="rounded-full bg-[var(--header-tag-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--header-tag-text)]">{selected ? "已选择" : `${choices.options.length} 个选项`}</span>
    </header>
    <div className="space-y-3.5 p-4">
      <p id={titleId} className="m-0 font-semibold leading-relaxed">{choices.prompt}</p>
      <div className="grid gap-2">{choices.options.map((option, index) => {
        const isSelected = selected === option;
        return <button key={option} type="button" disabled={disabled || Boolean(selected) || !onChoose} aria-pressed={isSelected} onClick={() => {
          if (sent.current || disabled || !onChoose) return;
          sent.current = true;
          onChoose(buildStoryChoicePrompt(option));
        }} className={`group flex min-h-12 items-center gap-3 rounded-xl border-[1.5px] px-3.5 py-3 text-left text-sm transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-default ${isSelected ? "border-[var(--settings-selected-border)] bg-[var(--settings-selected-bg)] font-semibold text-[var(--settings-selected-text)]" : `border-transparent bg-[var(--surface-subtle)] font-medium text-[var(--ai-bubble-text)] enabled:hover:bg-[var(--tool-bg)] ${disabled ? "opacity-60" : ""}`}`}>
          <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-semibold transition-colors duration-150 ${isSelected ? "bg-[var(--accent)] text-[var(--accent-text)]" : "bg-[var(--surface-elevated)] text-[var(--header-subtitle)] ring-1 ring-[var(--divider)]"}`}>{isSelected ? <Check className="h-3.5 w-3.5" /> : index + 1}</span>
          <span className="min-w-0 flex-1 break-words">{option}</span>
          {!isSelected ? <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--header-subtitle)] transition-transform duration-150 group-enabled:group-hover:translate-x-0.5" /> : <span className="shrink-0 text-xs font-semibold text-[var(--settings-selected-muted)]">已选择</span>}
        </button>;
      })}</div>
      <p className="m-0 text-xs text-[var(--header-subtitle)]">{disabled ? selected ? "这一步的选择已保留。" : "这是之前回合的选项。" : "点击一个选项继续，也可以在输入框写下自己的行动。"}</p>
    </div>
  </section>;
}
