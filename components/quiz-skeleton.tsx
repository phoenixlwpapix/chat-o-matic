import { BookOpenCheck } from "lucide-react";

export function QuizSkeleton({ stage = "generating" }: { stage?: "generating" | "validating" }) {
  return <section role="status" aria-live="polite" aria-busy="true" aria-label={stage === "validating" ? "正在核对答案" : "题目生成中"} className="my-4 min-w-0 overflow-hidden rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)]" style={{ boxShadow: "0 2px 10px -4px rgba(var(--shadow-color), 0.06)" }}>
    <header className="flex items-center justify-between gap-2 border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold">
      <span className="inline-flex items-center gap-2"><BookOpenCheck aria-hidden="true" className="h-4 w-4 text-[var(--accent)]" />{stage === "validating" ? "正在核对答案" : "题目生成中"}</span>
      <span aria-hidden="true" className="h-5 w-14 rounded-full bg-[var(--surface-subtle)] motion-safe:animate-pulse" />
    </header>
    <div aria-hidden="true" className="space-y-4 p-4 motion-safe:animate-pulse">
      <div className="space-y-2"><div className="h-4 w-5/6 rounded-md bg-[var(--surface-subtle)]" /><div className="h-4 w-2/3 rounded-md bg-[var(--surface-subtle)]" /></div>
      <div className="space-y-2">{[0, 1, 2, 3].map((index) => <div key={index} className="flex min-h-12 items-center gap-3 rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5"><div className="h-7 w-7 shrink-0 rounded-lg bg-[var(--surface-elevated)]" /><div className="h-3.5 w-1/2 rounded-md bg-[var(--surface-elevated)]" /></div>)}</div>
    </div>
  </section>;
}
