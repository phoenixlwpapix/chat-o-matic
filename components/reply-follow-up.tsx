"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MessageCircleQuestion } from "lucide-react";

interface ReplyFollowUpScope {
  selecting: boolean;
  activeId: string | null;
  available: number;
  allowEntry: boolean;
  setTrigger: (node: HTMLButtonElement | null) => void;
  register: (id: string) => () => void;
  select: (id: string) => void;
  toggle: () => void;
  close: (restoreFocus?: boolean) => void;
}
const ReplyFollowUpContext = createContext<ReplyFollowUpScope | null>(null);
export const useReplyFollowUp = () => useContext(ReplyFollowUpContext);

export function ReplyFollowUpProvider({ disabled, allowEntry = true, children }: { disabled: boolean; allowEntry?: boolean; children: ReactNode }) {
  const [selection, setSelection] = useState<{ selecting: boolean; activeId: string | null }>({ selecting: false, activeId: null });
  const [available, setAvailable] = useState(0);
  const targets = useRef(new Set<string>());
  const triggerRef = useRef<HTMLButtonElement>(null);
  const setTrigger = useCallback((node: HTMLButtonElement | null) => { triggerRef.current = node; }, []);
  const register = useCallback((id: string) => {
    targets.current.add(id);
    setAvailable(targets.current.size);
    return () => { targets.current.delete(id); setAvailable(targets.current.size); };
  }, []);
  // Reset transient interaction without remounting the reply or losing quiz drafts.
  if (disabled && (selection.selecting || selection.activeId !== null)) setSelection({ selecting: false, activeId: null });
  const close = useCallback((restoreFocus = false) => {
    setSelection({ selecting: false, activeId: null });
    if (restoreFocus) triggerRef.current?.focus();
  }, []);
  const select = useCallback((id: string) => {
    setSelection((current) => ({ ...current, activeId: id }));
  }, []);
  const toggle = useCallback(() => {
    setSelection((current) => ({ selecting: !current.selecting, activeId: null }));
  }, []);
  const selecting = selection.selecting && !disabled;
  const activeId = disabled ? null : selection.activeId;
  const contextValue = useMemo(
    () => ({
      selecting,
      activeId,
      available,
      allowEntry,
      setTrigger,
      register,
      select,
      toggle,
      close,
    }),
    [selecting, activeId, available, allowEntry, setTrigger, register, select, toggle, close],
  );
  return <ReplyFollowUpContext.Provider value={contextValue}><div className="contents" onKeyDown={(event) => {
    if (event.key === "Escape" && (selection.selecting || selection.activeId)) { event.stopPropagation(); close(true); }
  }}>{children}</div></ReplyFollowUpContext.Provider>;
}

export function ReplyFollowUpButton({ disabled, className, style }: { disabled: boolean; className: string; style?: CSSProperties }) {
  const scope = useReplyFollowUp();
  if (!scope || !scope.available || (!scope.allowEntry && scope.available < 2)) return null;
  return (
    <>
      <button
        ref={(node) => scope.setTrigger(node)}
        type="button"
        disabled={disabled}
        aria-pressed={scope.selecting}
        onClick={scope.toggle}
        className={className}
        style={
          scope.selecting
            ? {
                ...style,
                backgroundColor: "var(--accent-soft)",
                color: "var(--settings-selected-text)",
              }
            : style
        }
      >
        <MessageCircleQuestion aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        {scope.selecting ? "取消选择" : "追问某段"}
      </button>
      {scope.selecting ? (
        <span role="status" className="text-xs font-medium text-[var(--header-subtitle)]">
          轻点想追问的段落
        </span>
      ) : null}
    </>
  );
}
