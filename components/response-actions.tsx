"use client";

import type { CSSProperties } from "react";
import {
  BookOpenCheck,
  Check,
  Copy,
  RefreshCw,
  ScanSearch,
  Sparkles,
  Waypoints,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  CircleHelp,
  ChartPie,
  Ellipsis,
  Lightbulb,
  Shuffle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ReplyFollowUpButton } from "@/components/reply-follow-up";

import { getResponseActions, getMoreResponseActions, type ResponseAction, type ResponseActionContext } from "@/lib/response-actions";
export { RESPONSE_ACTIONS, type ResponseAction } from "@/lib/response-actions";

const ACTION_ICONS: Record<ResponseAction, LucideIcon> = {
  simplify: Sparkles, example: Waypoints, quiz: BookOpenCheck, verify: ScanSearch,
  "next-quiz": ArrowRight, "easier-quiz": ArrowDown, "harder-quiz": ArrowUp, "explain-quiz": CircleHelp,
  "quiz-summary": ChartPie,
  principle: Lightbulb, perspective: Shuffle,
};

interface ResponseActionsProps {
  disabled: boolean;
  showLearningActions: boolean;
  isCopied: boolean;
  isRegenerating: boolean;
  onAction: (action: ResponseAction) => void;
  onCopy: () => void;
  context?: ResponseActionContext;
  grouped?: boolean;
  personaId?: string;
  substantive?: boolean;
  onRegenerate: () => void;
}

export function ResponseActions({
  disabled,
  showLearningActions,
  isCopied,
  isRegenerating,
  onAction,
  onCopy,
  context = "answer",
  grouped = false,
  personaId = "default",
  substantive = false,
  onRegenerate,
}: ResponseActionsProps) {
  const chipClassName = cn(
    "inline-flex items-center gap-1.5 rounded-full bg-[var(--fb-inactive-bg)] px-3 py-1 text-xs font-medium text-[var(--fb-inactive-text)]",
    "transition-[background-color,color,opacity,transform] duration-150",
    "hover:opacity-85 active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-45",
  );

  const primaryChipClassName = cn(
    "inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-text)]",
    "transition-[background-color,opacity,transform] duration-150",
    "hover:bg-[var(--accent-hover)] active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-45",
  );

  const chipStyle: CSSProperties = {};

  const iconButtonClassName = cn(
    "inline-flex h-7 w-7 items-center justify-center rounded-full bg-transparent text-[var(--fb-inactive-text)]",
    "transition-[background-color,color,opacity,transform] duration-150",
    "hover:bg-[var(--sidebar-hover)] hover:text-[var(--header-text)] active:scale-[0.96]",
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-45",
  );

  return (
    <div
      className="mt-2.5 flex flex-wrap items-center gap-1.5"
      aria-label="回复操作"
    >
      {showLearningActions
        ? getResponseActions(context, grouped, personaId, substantive).map((action) => {
            const Icon = ACTION_ICONS[action.id];
            const primary = action.id === "next-quiz" && context !== "quiz-unanswered";
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => onAction(action.id)}
                disabled={disabled}
                className={primary ? primaryChipClassName : chipClassName}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                {action.label}
              </button>
            );
          })
        : null}

      <ReplyFollowUpButton disabled={disabled} className={chipClassName} style={chipStyle} />

      {showLearningActions ? (
        <details
          className="relative"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary
            aria-label="更多回复操作"
            title="更多操作"
            className={cn(
              iconButtonClassName,
              "list-none cursor-pointer [&::-webkit-details-marker]:hidden",
            )}
          >
            <Ellipsis aria-hidden="true" className="h-3.5 w-3.5" />
          </summary>
          <div
            className="absolute bottom-full left-0 z-20 mb-2 grid min-w-36 gap-0.5 rounded-2xl border border-[var(--divider)] bg-[var(--surface-elevated)] p-1.5"
            style={{ boxShadow: "var(--shadow-soft)" }}
          >
            {getMoreResponseActions(context, personaId).map((action) => {
              const Icon = ACTION_ICONS[action.id];
              return (
                <button
                  key={action.id}
                  type="button"
                  disabled={disabled}
                  className="inline-flex min-h-9 w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-[var(--fb-inactive-text)] transition-[background-color,color] duration-150 hover:bg-[var(--sidebar-hover)] hover:text-[var(--header-text)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
                  onClick={(event) => {
                    event.currentTarget.closest("details")?.removeAttribute("open");
                    onAction(action.id);
                  }}
                >
                  <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  {action.label}
                </button>
              );
            })}
          </div>
        </details>
      ) : null}

      {showLearningActions && context !== "quiz-unanswered" && context !== "quiz-answered" ? (
        <button
          type="button"
          onClick={onRegenerate}
          disabled={disabled}
          className={iconButtonClassName}
          aria-label="重新生成回复"
          title="重新生成"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5",
              isRegenerating && "animate-spin motion-reduce:animate-none",
            )}
          />
        </button>
      ) : null}

      <button
        type="button"
        onClick={onCopy}
        className={iconButtonClassName}
        aria-label={isCopied ? "回复已复制" : "复制回复"}
        title={isCopied ? "已复制" : "复制"}
      >
        {isCopied ? (
          <Check
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[var(--quiz-correct-text)]"
          />
        ) : (
          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}
