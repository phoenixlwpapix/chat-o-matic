"use client";

import { useId, useState } from "react";
import { Languages, RotateCcw } from "lucide-react";
import { extractDraftSentenceText, parseSentence, SENTENCE_ROLES, type SentenceSpec } from "@/lib/sentences";
import { ParagraphFollowUp } from "@/components/paragraph-follow-up";

export function ChatSentence({ raw, pending, onFollowUp }: { raw: string; pending: boolean; onFollowUp?: (prompt: string) => void }) {
  const sentence = pending ? null : parseSentence(raw);
  if (!sentence) {
    if (pending) {
      return <div role="status" className="not-prose my-4 rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] p-4 text-sm text-[var(--header-subtitle)]">句子拆解中…</div>;
    }
    const draftSentence = extractDraftSentenceText(raw);
    const retryPrompt = draftSentence
      ? `请把下面这句英文按分句拆成更短、清晰的句子拆解卡逐段讲解（如有明显拼写笔误请先简要指出并统一拼写）：\n${draftSentence}`
      : "刚才的句子拆解卡格式有误，请把这句英文按分句拆成更短、清晰的句子拆解卡重新讲解。";
    return <div role="status" className="not-prose my-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] p-4 text-sm text-[var(--header-subtitle)]">
      <span>这张句子拆解卡的数据不完整或片段与原句不符。</span>
      {onFollowUp ? <button type="button" onClick={() => onFollowUp(retryPrompt)} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-text)] transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"><RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />按分句重新拆解</button> : null}
    </div>;
  }
  return <SentenceCard key={raw} sentence={sentence} onFollowUp={onFollowUp} />;
}

function SentenceCard({ sentence, onFollowUp }: { sentence: SentenceSpec; onFollowUp?: (prompt: string) => void }) {
  const [active, setActive] = useState(0);
  const titleId = useId();
  const detailId = useId();
  const selected = sentence.chunks[active];
  return <section aria-labelledby={titleId} className="classic-surface not-prose my-4 min-w-0 overflow-hidden rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)]" style={{ boxShadow: "0 2px 10px -4px rgba(var(--shadow-color), 0.06)" }}>
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--divider)] px-4 py-3">
      <span className="inline-flex items-center gap-2"><Languages aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)]" /><span id={titleId} className="text-sm font-semibold">{sentence.label ? `句子拆解 · ${sentence.label}` : "句子拆解"}</span></span>
      <span className="rounded-full bg-[var(--header-tag-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--header-tag-text)]">{sentence.chunks.length} 个成分</span>
    </header>
    <div className="space-y-4 p-4">
      <div className="max-w-[780px] break-words text-base font-semibold leading-relaxed"><ParagraphFollowUp quote={sentence.sentence} onFollowUp={onFollowUp}><span lang="en">{sentence.sentence}</span></ParagraphFollowUp></div>
      <p className="m-0 max-w-[780px] text-sm leading-relaxed text-[var(--header-subtitle)]">{sentence.translation}</p>
      <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5"><p className="m-0 mb-1.5 inline-flex rounded-full bg-[var(--header-tag-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--header-tag-text)]">先看主干</p><p lang="en" className="m-0 max-w-[780px] break-words font-semibold text-[var(--ai-bubble-text)]">{sentence.backbone}</p></div>
      <div><p className="m-0 mb-2 text-xs text-[var(--header-subtitle)]">点击句子片段，查看它在句中的作用</p>
        <div role="group" aria-label="句子成分" className="flex flex-wrap gap-2">
          {sentence.chunks.map((chunk, index) => {
            const isSelected = active === index;
            return <button key={index} type="button" aria-pressed={isSelected} aria-controls={detailId} onClick={() => setActive(index)} className={`max-w-full space-y-0.5 rounded-xl border-[1.5px] px-3.5 py-2 text-left transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${isSelected ? "border-[var(--settings-selected-border)] bg-[var(--settings-selected-bg)] text-[var(--settings-selected-text)]" : "border-transparent bg-[var(--surface-subtle)] text-[var(--ai-bubble-text)] hover:bg-[var(--tool-bg)]"}`}><span className={`block text-[11px] font-semibold ${isSelected ? "text-[var(--settings-selected-muted)]" : "text-[var(--header-subtitle)]"}`}>{SENTENCE_ROLES[chunk.role]}</span><span lang="en" className="block break-words text-sm font-semibold">{chunk.text}</span></button>;
          })}
        </div>
      </div>
      <div id={detailId} aria-live="polite" className="rounded-xl bg-[var(--surface-subtle)] p-3.5 text-sm leading-relaxed">
        <p className="m-0 mb-1 font-semibold">{SENTENCE_ROLES[selected.role]} · <span lang="en">{selected.text}</span></p>
        <div className="max-w-[780px]"><ParagraphFollowUp key={active} quote={`原句：${sentence.sentence}\n片段：${selected.text}\n解释：${selected.explanation}`} onFollowUp={onFollowUp}>{selected.explanation}</ParagraphFollowUp></div>
      </div>
      {sentence.vocabulary.length ? <dl className="m-0 space-y-2.5 border-t border-[var(--divider)] pt-3.5 text-sm">{sentence.vocabulary.map((item, index) => <div key={index}><dt lang="en" className="font-semibold text-[var(--ai-bubble-text)]">{item.word}</dt><dd className="m-0 mt-0.5 max-w-[780px] leading-relaxed text-[var(--header-subtitle)]">{item.meaning}</dd></div>)}</dl> : null}
    </div>
  </section>;
}
