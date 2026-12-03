"use client";

import { createContext, useContext, useId, useState } from "react";
import { BookOpenCheck, Check } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { remarkHtmlBreaks } from "@/lib/markdown";
import { getQuizItems, isCorrectAnswer, matchesQuizRaw, parseQuizCard, type QuizAnswer, type QuizSpec } from "@/lib/quizzes";
import { ParagraphFollowUp } from "@/components/paragraph-follow-up";

const QuizTextContext = createContext<{ text: string; context: string; onFollowUp?: (prompt: string) => void }>({ text: "", context: "" });
const QuizParagraph: NonNullable<Components["p"]> = ({ children, node }) => {
  const { text, context, onFollowUp } = useContext(QuizTextContext);
  const start = node?.position?.start.offset;
  const end = node?.position?.end.offset;
  const quote = start !== undefined && end !== undefined ? text.slice(start, end) : text;
  return <ParagraphFollowUp quote={context ? `${context}\n${quote}` : quote} onFollowUp={onFollowUp}>{children}</ParagraphFollowUp>;
};
const QUIZ_TEXT_COMPONENTS: Components = { p: QuizParagraph };

function QuizText({ text, onFollowUp, context = "" }: { text: string; onFollowUp?: (prompt: string) => void; context?: string }) {
  return <div className="quiz-text markdown-content min-w-0 max-w-[780px] break-words">
    <QuizTextContext.Provider value={{ text, context, onFollowUp }}>
    <ReactMarkdown remarkPlugins={[remarkCjkFriendly, remarkMath, remarkHtmlBreaks]} rehypePlugins={[rehypeKatex]} disallowedElements={["img", "pre"]} unwrapDisallowed components={QUIZ_TEXT_COMPONENTS}>{text}</ReactMarkdown>
    </QuizTextContext.Provider>
  </div>;
}

export interface QuizControls {
  answers: QuizAnswer[];
  disabled: boolean;
  onSubmit?: (answer: QuizAnswer) => void;
  onFollowUp?: (text: string) => void;
}

function QuizQuestion({ quiz, selected, submitted, disabled, number, onChange, onFollowUp }: {
  quiz: QuizSpec; selected: number[]; submitted: boolean; disabled: boolean; number?: number; onChange: (index: number) => void; onFollowUp?: (prompt: string) => void;
}) {
  const titleId = useId();
  const correct = isCorrectAnswer(quiz, selected);
  const interactive = !disabled && !submitted;
  return <div className="flex flex-col gap-3">
      {number !== undefined ? <p className="m-0 text-xs font-semibold text-[var(--header-subtitle)]">第 {number} 题 · {quiz.type === "multiple" ? "多选" : quiz.type === "boolean" ? "判断" : "单选"}</p> : null}
      <div id={titleId} className="font-semibold"><QuizText text={quiz.question} /></div>
      <fieldset aria-labelledby={titleId} disabled={disabled || submitted} className="m-0 min-w-0 space-y-2 border-0 p-0">
        <legend className="mb-2.5 text-xs text-[var(--header-subtitle)]">{number !== undefined ? quiz.type === "multiple" ? "为本题选择所有符合条件的选项" : "为本题选择一个答案" : quiz.type === "multiple" ? "选择所有符合条件的选项，再提交" : "选择一个答案，再提交"}</legend>
        {quiz.options.map((option, index) => {
          const checked = selected.includes(index);
          const right = submitted && quiz.answer.includes(index);
          const optionStateClass = right
            ? "border-transparent bg-[var(--quiz-correct-bg)] text-[var(--quiz-correct-text)]"
            : checked
              ? "border-[var(--settings-selected-border)] bg-[var(--settings-selected-bg)] text-[var(--settings-selected-text)]"
              : interactive
                ? "border-transparent bg-[var(--surface-subtle)] text-[var(--ai-bubble-text)] hover:bg-[var(--tool-bg)]"
                : "border-transparent bg-[var(--surface-subtle)] text-[var(--ai-bubble-text)]";
          const letterStateClass = right
            ? "bg-[var(--quiz-correct-text)] text-[var(--surface-elevated)]"
            : checked
              ? "bg-[var(--accent)] text-[var(--accent-text)]"
              : "bg-[var(--surface-elevated)] text-[var(--header-subtitle)] ring-1 ring-[var(--divider)]";
          return <label key={index} className={`quiz-option relative flex min-h-14 items-start gap-3 rounded-xl border-[1.5px] px-3.5 py-3 transition-[background-color,border-color,color] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] ${interactive ? "cursor-pointer" : "cursor-default"} ${optionStateClass}`}>
            <input className="peer sr-only" type={quiz.type === "multiple" ? "checkbox" : "radio"} name={titleId} checked={checked} onChange={() => onChange(index)} />
            <span className={`quiz-option-letter flex shrink-0 items-center justify-center rounded-lg font-semibold transition-colors duration-150 ${letterStateClass}`}>{String.fromCharCode(65 + index)}</span>
            <div className="min-w-0 flex-1"><QuizText text={option} /></div>
            {submitted && (checked || right) && <span className="quiz-option-status inline-flex shrink-0 items-center gap-1 text-xs font-semibold">{right && <Check aria-label="正确选项" className="h-4 w-4" />}{checked ? "已选" : ""}</span>}
          </label>;
        })}
      </fieldset>
      {submitted ? <div role="status" className={`space-y-2 rounded-xl p-4 ${correct ? "bg-[var(--quiz-correct-bg)] text-[var(--quiz-correct-text)]" : "bg-[var(--surface-subtle)] text-[var(--ai-bubble-text)]"}`}>
        <p className="m-0 text-sm font-semibold">{correct ? "答对了！" : "这次还差一点，看看解析"}</p>
        <p className={`m-0 text-xs font-semibold ${correct ? "opacity-90" : "text-[var(--header-subtitle)]"}`}>正确答案：{quiz.answer.map((index) => String.fromCharCode(65 + index)).join("、")}</p>
        <div className="text-sm leading-relaxed"><QuizText text={quiz.explanation} context={`对应题目：${quiz.question.slice(0, 400)}`} onFollowUp={onFollowUp} /></div>
      </div> : null}
  </div>;
}

export function ChatQuiz({ raw, pending, quizKey, legacyQuizKey, answers, disabled, onSubmit, onFollowUp }: QuizControls & { raw: string; pending: boolean; quizKey: string; legacyQuizKey?: string }) {
  const [drafts, setDrafts] = useState<number[][]>([]);
  const titleId = useId();
  const card = pending ? null : parseQuizCard(raw);
  const stored = answers.find((answer) => (answer.key === quizKey || answer.key === legacyQuizKey) && matchesQuizRaw(raw, answer.raw));
  if (!card) return <div role="status" className="not-prose my-4 rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] p-4 text-sm text-[var(--header-subtitle)]">
    {pending ? "题目生成中…" : "这道题的数据不完整或答案格式有误，请让助手重新出题。"}
  </div>;
  const grouped = "questions" in card;
  const items = getQuizItems(card);
  const selections = stored ? stored.selections ?? [stored.selected] : drafts;
  const completed = items.filter((_, index) => selections[index]?.length).length;
  const submitted = Boolean(stored);
  const correctCount = submitted ? items.filter((item, index) => isCorrectAnswer(item, selections[index] ?? [])).length : 0;
  return <section className="classic-surface not-prose my-4 min-w-0 overflow-hidden rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)]" aria-labelledby={titleId} style={{ boxShadow: "0 2px 10px -4px rgba(var(--shadow-color), 0.06)" }}>
    <header className="flex items-center justify-between gap-2 border-b border-[var(--divider)] px-4 py-3">
      <span id={titleId} className="inline-flex items-center gap-2 text-sm font-semibold"><BookOpenCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)]" />{grouped ? card.type === "cloze" ? "完形填空" : "阅读理解" : "随堂一题"}</span>
      <span className="rounded-full bg-[var(--header-tag-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--header-tag-text)]">{grouped ? `共 ${items.length} 题` : card.type === "multiple" ? "多选题" : card.type === "boolean" ? "判断题" : "单选题"}</span>
    </header>
    <div className="flex flex-col gap-5 p-4">
      {grouped ? <div className="space-y-2.5 rounded-xl bg-[var(--surface-subtle)] p-3.5">
        <p className="m-0 text-xs font-semibold text-[var(--header-subtitle)]">{card.type === "cloze" ? "阅读文章，为每个编号空位选择答案" : "阅读文章，完成下面的问题"}</p>
        <QuizText text={card.passage} onFollowUp={onFollowUp} />
      </div> : null}
      {grouped ? <p role="status" className={`m-0 text-xs font-semibold ${submitted ? "text-[var(--quiz-correct-text)]" : "text-[var(--header-subtitle)]"}`}>{submitted ? `已提交 · 答对 ${correctCount}/${items.length} 题` : `已完成 ${completed}/${items.length} 题 · 整组提交后显示答案和解析`}</p> : null}
      {items.map((item, questionIndex) => <div key={questionIndex} className={questionIndex ? "border-t border-[var(--divider)] pt-5" : ""}>
        <QuizQuestion quiz={item} number={grouped ? questionIndex + 1 : undefined} selected={selections[questionIndex] ?? []} submitted={submitted} disabled={disabled || !onSubmit} onFollowUp={onFollowUp} onChange={(optionIndex) => setDrafts((current) => {
          const updated = items.map((_, index) => current[index] ?? []);
          const selected = updated[questionIndex];
          updated[questionIndex] = item.type === "multiple" ? selected.includes(optionIndex) ? selected.filter((value) => value !== optionIndex) : [...selected, optionIndex] : [optionIndex];
          return updated;
        })} />
      </div>)}
      {!submitted ? <button type="button" disabled={disabled || !onSubmit || completed !== items.length} onClick={() => {
        const sorted = items.map((_, index) => [...selections[index]].sort((a, b) => a - b));
        onSubmit?.({ key: quizKey, raw, selected: grouped ? [] : sorted[0], ...(grouped ? { selections: sorted } : {}) });
      }} className="min-h-10 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-text)] transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40">{grouped ? "提交整组答案" : "提交答案"}</button> : null}
    </div>
  </section>;
}
