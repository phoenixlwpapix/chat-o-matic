"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Backpack, Compass, MapPin, Search } from "lucide-react";
import { ADVENTURE_SCENE_PATH, type AdventureState, type AdventureUpdate } from "@/lib/adventure";
import { createAdventureSurface } from "@/lib/adventure-surface";
import { buildStoryChoicePrompt } from "@/lib/story-choices";

export function ChatAdventure({ update, messageId, disabled, awaitingUpdate, onRetry, onChoose, onMount }: {
  update: AdventureUpdate;
  messageId: string;
  disabled: boolean;
  awaitingUpdate: boolean;
  onRetry?: () => void;
  onChoose: (prompt: string) => void;
  onMount: () => void;
}) {
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const submittedMessage = useRef<string | null>(null);
  const [bridge] = useState(() => createAdventureSurface());
  const [subscribe] = useState(() => (onChange: () => void) => {
    const subscription = bridge.surface.dataModel.subscribe(ADVENTURE_SCENE_PATH, onChange);
    return () => subscription.unsubscribe();
  });

  useEffect(() => {
    bridge.processor.processMessages(update);
  }, [bridge, update]);

  useEffect(() => { onMount(); }, [onMount]);

  useEffect(() => {
    const subscription = bridge.surface.onAction.subscribe(({ name, context }) => {
      if (name === "chooseAction" && typeof context.action === "string") onChoose(buildStoryChoicePrompt(context.action));
    });
    return () => subscription.unsubscribe();
  }, [bridge, onChoose]);

  const scene = useSyncExternalStore(subscribe, () => bridge.surface.dataModel.get<AdventureState | undefined>(ADVENTURE_SCENE_PATH));
  const current = scene ?? update.updateDataModel.value;

  return (
    <section aria-labelledby={titleId} className="classic-surface w-full min-w-0 max-w-[780px] overflow-hidden rounded-[18px] border border-[var(--divider)] bg-[var(--surface-elevated)] text-[var(--ai-bubble-text)]" style={{ boxShadow: "0 2px 10px -4px rgba(var(--shadow-color), 0.06)" }}>
      <header className="flex items-center justify-between gap-3 border-b border-[var(--divider)] px-4 py-3">
        <h2 id={titleId} ref={headingRef} tabIndex={-1} className="flex items-center gap-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
          <Compass aria-hidden="true" className="size-4 shrink-0 text-[var(--accent)]" />探索面板
        </h2>
        {current.ended && <span className="rounded-full bg-[var(--header-tag-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--header-tag-text)]">冒险已结束</span>}
      </header>
      <div className="space-y-3.5 p-4">
        <p className="flex items-start gap-2 font-semibold [overflow-wrap:anywhere]">
          <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0 text-[var(--accent)]" /><span className="sr-only">当前地点：</span>{current.location}
        </p>
        <p className="sr-only" role="status">{current.ended ? "冒险已结束。" : ""}当前地点：{current.location}。背包 {current.inventory.length} 件物品，已发现 {current.clues.length} 条线索。</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <AdventureNotes title="背包" empty="背包是空的" icon={Backpack} items={current.inventory} />
          <AdventureNotes title="线索" empty="还没有发现线索" icon={Search} items={current.clues} />
        </div>
        {awaitingUpdate ? <p className="text-sm text-[var(--header-subtitle)]">正在更新行动选项…</p> : null}
        {onRetry ? (
          <div className="space-y-2.5 rounded-xl bg-[var(--surface-subtle)] p-3.5">
            <p role="status" className="text-sm">行动选项暂时未更新。可以重试这一回合，或直接输入下一步行动。</p>
            <button type="button" onClick={onRetry} className="min-h-10 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-text)] transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">重试这一回合</button>
          </div>
        ) : null}
        {current.actions.length > 0 && !disabled && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[var(--header-subtitle)]">下一步行动</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {current.actions.map((action) => (
                <button key={action} type="button" disabled={disabled || !scene?.actions.includes(action) || !update.updateDataModel.value.actions.includes(action)} onClick={() => {
                  if (submittedMessage.current === messageId) return;
                  submittedMessage.current = messageId;
                  headingRef.current?.focus({ preventScroll: true });
                  void bridge.dispatchAction(action);
                }} className="group flex min-h-11 items-center justify-between gap-2.5 rounded-xl border-[1.5px] border-transparent bg-[var(--surface-subtle)] px-3.5 py-2.5 text-left text-sm font-medium text-[var(--ai-bubble-text)] [overflow-wrap:anywhere] transition-[background-color,border-color,color] duration-150 enabled:hover:border-[var(--settings-selected-border)] enabled:hover:bg-[var(--settings-selected-bg)] enabled:hover:text-[var(--settings-selected-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-50">
                  {action}<ArrowRight aria-hidden="true" className="size-4 shrink-0 text-[var(--header-subtitle)] transition-transform duration-150 group-enabled:group-hover:translate-x-0.5 group-enabled:group-hover:text-[var(--settings-selected-text)]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function AdventureNotes({ title, empty, icon: Icon, items }: {
  title: string;
  empty: string;
  icon: typeof Backpack;
  items: string[];
}) {
  return (
    <div className="min-w-0 rounded-xl bg-[var(--surface-subtle)] px-3.5 py-3 text-sm [overflow-wrap:anywhere]">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--header-subtitle)]"><Icon aria-hidden="true" className="size-3.5 shrink-0 text-[var(--accent)]" />{title} <span className="rounded-full bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--ai-bubble-text)]">{items.length}</span></h3>
      {items.length ? (
        <ul className="ml-4 mt-1.5 list-disc space-y-1 leading-relaxed text-[var(--ai-bubble-text)]">{items.map((item) => <li key={item}>{item}</li>)}</ul>
      ) : <p className="mt-1.5 text-xs leading-relaxed text-[var(--header-subtitle)]">{empty}</p>}
    </div>
  );
}
