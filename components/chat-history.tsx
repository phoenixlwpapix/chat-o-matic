"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { History, Trash2, MessageSquare, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/lib/use-chat-history";
import { getPersonaById } from "@/lib/personas";
import { MAX_FAVORITE_SESSIONS } from "@/lib/chat-history";

interface ChatHistoryProps {
  sessions: ChatSession[];
  searchQuery?: string;
  currentSessionId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  variant?: "dropdown" | "sidebar";
}

/** Format a timestamp to a short relative string */
function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  return new Date(ts).toLocaleDateString("zh-CN");
}

function sessionContext(session: ChatSession): string {
  return getPersonaById(session.personaId).name;
}

function SessionTitle({ title, className }: { title: string; className: string }) {
  const titleRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = titleRef.current;
    if (!element) return;
    const desktopPointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const updateTooltip = () => {
      if (desktopPointer.matches && element.scrollWidth > element.clientWidth) {
        element.title = title;
      } else {
        element.removeAttribute("title");
      }
    };
    const observer = new ResizeObserver(updateTooltip);
    observer.observe(element);
    desktopPointer.addEventListener("change", updateTooltip);
    updateTooltip();
    return () => {
      observer.disconnect();
      desktopPointer.removeEventListener("change", updateTooltip);
    };
  }, [title]);

  return <span ref={titleRef} className={className}>{title}</span>;
}

interface SidebarSessionRowProps {
  session: ChatSession;
  isActive: boolean;
  favoriteCount: number;
  confirmDeleteId: string | null;
  onSelect: (id: string) => void;
  onFavorite: (event: React.MouseEvent, id: string) => void;
  onDelete: (event: React.MouseEvent, id: string) => void;
}

function SidebarSessionRow({
  session,
  isActive,
  favoriteCount,
  confirmDeleteId,
  onSelect,
  onFavorite,
  onDelete,
}: SidebarSessionRowProps) {
  const isConfirmingDelete = confirmDeleteId === session.id;

  return (
    <div
      className={cn(
        "history-row group/item relative flex items-center rounded-xl text-left transition-[background-color,color] duration-150",
        isActive
          ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-text)]"
          : "text-[var(--foreground)] hover:bg-[var(--sidebar-hover)]",
      )}
      data-active={isActive}
      data-confirm-delete={isConfirmingDelete}
    >
      <button
        type="button"
        onClick={() => onSelect(session.id)}
        className={cn(
          "history-select flex min-w-0 flex-1 items-center gap-2 py-2 pl-2.5 text-left transition-[padding] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2",
          isActive || isConfirmingDelete
            ? "pr-16"
            : "pr-2.5 group-hover/item:pr-16",
        )}
      >
        {session.isFavorite ? (
          <Star
            className="h-3 w-3 shrink-0"
            fill="var(--accent)"
            style={{ color: "var(--accent)" }}
            aria-hidden="true"
          />
        ) : null}
        <span className="min-w-0 flex-1">
          <SessionTitle
            title={session.title}
            className={cn(
              "block truncate text-xs",
              isActive ? "font-semibold" : "font-medium",
            )}
          />
          <span
            className="mt-0.5 block truncate text-[10px]"
            style={{ color: "var(--header-subtitle)" }}
          >
            {sessionContext(session)} · {relativeTime(session.updatedAt)}
          </span>
        </span>
      </button>
      <div
        className={cn(
          "history-actions absolute right-1 top-1/2 flex h-8 w-16 -translate-y-1/2 items-center justify-end gap-0.5 rounded-lg pl-1 transition-opacity duration-150",
          isActive || isConfirmingDelete
            ? "opacity-100"
            : "opacity-0 group-hover/item:opacity-100 group-focus-within/item:opacity-100",
        )}
        style={{
          backgroundColor: isActive ? "var(--sidebar-active-bg)" : "var(--sidebar-bg)",
        }}
      >
        <button
          type="button"
          onClick={(event) => onFavorite(event, session.id)}
          disabled={!session.isFavorite && favoriteCount >= MAX_FAVORITE_SESSIONS}
          className={cn(
            "shrink-0 rounded-lg p-1.5 transition-[transform,background-color] duration-150 hover:bg-[var(--sidebar-hover)] disabled:cursor-not-allowed disabled:opacity-25",
            isConfirmingDelete && "invisible",
          )}
          aria-label={session.isFavorite ? `取消收藏${session.title}` : `收藏${session.title}`}
          title={
            !session.isFavorite && favoriteCount >= MAX_FAVORITE_SESSIONS
              ? `收藏夹最多 ${MAX_FAVORITE_SESSIONS} 条`
              : session.isFavorite ? "取消收藏" : "收藏"
          }
        >
          <Star
            className="h-3.5 w-3.5"
            fill={session.isFavorite ? "var(--accent)" : "none"}
            style={{ color: session.isFavorite ? "var(--accent)" : "var(--fb-inactive-text)" }}
          />
        </button>
        <button
          type="button"
          onClick={(event) => onDelete(event, session.id)}
          className={cn(
            "shrink-0 transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2",
            isConfirmingDelete
              ? "absolute inset-0 flex items-center justify-center rounded-lg text-xs font-semibold"
              : "rounded-lg p-1.5 hover:bg-[var(--sidebar-hover)]",
          )}
          style={{
            backgroundColor: isConfirmingDelete ? "var(--hot-badge-bg)" : "transparent",
            color: isConfirmingDelete ? "var(--hot-badge-text)" : "var(--fb-inactive-text)",
          }}
          aria-label={isConfirmingDelete ? `确认删除${session.title}` : `删除${session.title}`}
          title={isConfirmingDelete ? "再次点击确认删除" : "删除"}
        >
          {isConfirmingDelete ? "删除" : <Trash2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

export function ChatHistory({
  sessions,
  searchQuery = "",
  currentSessionId,
  onSelect,
  onDelete,
  onToggleFavorite,
  variant = "dropdown",
}: ChatHistoryProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "favorites">("all");
  const favoriteCount = sessions.filter((session) => session.isFavorite).length;
  const query = searchQuery.trim().toLocaleLowerCase();
  const matchingSessions = query
    ? sessions.filter((session) => session.title.toLocaleLowerCase().includes(query))
    : sessions;
  const favoriteSessions = matchingSessions.filter((session) => session.isFavorite);
  const historySessions = matchingSessions.filter((session) => !session.isFavorite);
  const visibleSessions = filter === "favorites"
    ? favoriteSessions
    : matchingSessions;

  useEffect(() => {
    if (!confirmDeleteId) return;
    const cancelOutsideRow = (event: Event) => {
      const row = panelRef.current?.querySelector('[data-confirm-delete="true"]');
      if (!row || !(event.target instanceof Node) || !row.contains(event.target)) {
        setConfirmDeleteId(null);
      }
    };
    const cancel = () => setConfirmDeleteId(null);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    document.addEventListener("pointerdown", cancelOutsideRow);
    document.addEventListener("focusin", cancelOutsideRow);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", cancel);
    return () => {
      document.removeEventListener("pointerdown", cancelOutsideRow);
      document.removeEventListener("focusin", cancelOutsideRow);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", cancel);
    };
  }, [confirmDeleteId]);

  const handlePointerOut = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const row = event.target.closest('[data-confirm-delete="true"]');
    if (row && (!(event.relatedTarget instanceof Node) || !row.contains(event.relatedTarget))) {
      setConfirmDeleteId(null);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const row = panelRef.current?.querySelector('[data-confirm-delete="true"]');
    if (row && (!(event.relatedTarget instanceof Node) || !row.contains(event.relatedTarget))) {
      setConfirmDeleteId(null);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setConfirmDeleteId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setConfirmDeleteId(null);
      }
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSelect = useCallback(
    (id: string) => {
      onSelect(id);
      setOpen(false);
      setConfirmDeleteId(null);
    },
    [onSelect],
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      if (confirmDeleteId === id) {
        onDelete(id);
        setConfirmDeleteId(null);
      } else {
        setConfirmDeleteId(id);
      }
    },
    [onDelete, confirmDeleteId],
  );

  const handleFavorite = useCallback(
    (event: React.MouseEvent, id: string) => {
      event.stopPropagation();
      setConfirmDeleteId(null);
      onToggleFavorite(id);
    },
    [onToggleFavorite],
  );

  // ── Sidebar variant ──
  if (variant === "sidebar") {
    return (
      <div ref={panelRef} onPointerOut={handlePointerOut} onBlur={handleBlur} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {favoriteSessions.length > 0 ? (
            <section className="mb-4" aria-labelledby="favorite-sessions-heading">
              <div className="mb-1.5 flex items-center px-2">
                <p
                  id="favorite-sessions-heading"
                  className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide"
                  style={{ color: "var(--header-subtitle)" }}
                >
                  <Star className="h-3 w-3" fill="var(--accent)" style={{ color: "var(--accent)" }} aria-hidden="true" />
                  收藏
                </p>
              </div>
              <div className="space-y-0.5">
                {favoriteSessions.map((session) => (
                  <SidebarSessionRow
                    key={session.id}
                    session={session}
                    isActive={session.id === currentSessionId}
                    favoriteCount={favoriteCount}
                    confirmDeleteId={confirmDeleteId}
                    onSelect={handleSelect}
                    onFavorite={handleFavorite}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="history-sessions-heading">
            <p
              id="history-sessions-heading"
              className="mb-1.5 px-2 text-[11px] font-semibold tracking-wide"
              style={{ color: "var(--header-subtitle)" }}
            >
              历史记录
            </p>
            {historySessions.length === 0 ? (
              <p
                className="px-2 py-2 text-xs"
                style={{ color: "var(--header-subtitle)" }}
              >
                {query
                  ? favoriteSessions.length > 0 ? "没有其他匹配的历史记录" : "没有匹配的历史标题"
                  : favoriteSessions.length > 0 ? "暂无其他历史记录" : "暂无历史记录"}
              </p>
            ) : (
              <div className="space-y-0.5">
                {historySessions.map((session) => (
                  <SidebarSessionRow
                    key={session.id}
                    session={session}
                    isActive={session.id === currentSessionId}
                    favoriteCount={favoriteCount}
                    confirmDeleteId={confirmDeleteId}
                    onSelect={handleSelect}
                    onFavorite={handleFavorite}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div ref={panelRef} onPointerOut={handlePointerOut} onBlur={handleBlur} className="relative">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setConfirmDeleteId(null);
        }}
        aria-expanded={open}
        aria-label="历史记录"
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-xl",
          "transition-[background-color,color,transform] duration-150 hover:brightness-95 active:scale-[0.97]",
          "focus-visible:outline-2 focus-visible:outline-offset-2",
        )}
        style={{
          backgroundColor: "var(--tool-bg)",
          color: "var(--tool-text)",
        }}
        title="历史记录"
      >
        <History className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* Dropdown panel */}
      {open ? (
        <div
          className="absolute right-0 top-12 z-50 w-76 overflow-hidden rounded-2xl border"
          style={{
            borderColor: "var(--divider)",
            backgroundColor: "var(--surface-elevated)",
            boxShadow: "var(--shadow-modal)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between gap-3 border-b px-3.5 py-2.5"
            style={{
              borderColor: "var(--divider)",
              backgroundColor: "var(--surface-elevated)",
            }}
          >
            <p
              className="text-xs font-semibold tracking-wide"
              style={{ color: "var(--foreground)" }}
            >
              历史记录
            </p>
            <div
              className="inline-flex items-center gap-0.5 rounded-full p-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: "var(--surface-subtle)" }}
            >
              <button
                type="button"
                onClick={() => setFilter("all")}
                aria-pressed={filter === "all"}
                className="rounded-full px-2.5 py-0.5 transition-[background-color,color] duration-150"
                style={{
                  backgroundColor: filter === "all" ? "var(--surface-elevated)" : "transparent",
                  color: filter === "all" ? "var(--foreground)" : "var(--header-subtitle)",
                }}
              >
                全部
              </button>
              <button
                type="button"
                onClick={() => setFilter("favorites")}
                aria-pressed={filter === "favorites"}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 transition-[background-color,color] duration-150"
                style={{
                  backgroundColor: filter === "favorites" ? "var(--surface-elevated)" : "transparent",
                  color: filter === "favorites" ? "var(--foreground)" : "var(--header-subtitle)",
                }}
              >
                <Star
                  className="h-3 w-3"
                  fill={filter === "favorites" ? "var(--accent)" : "none"}
                  style={{ color: filter === "favorites" ? "var(--accent)" : "currentColor" }}
                  aria-hidden="true"
                />
                {favoriteCount}
              </button>
            </div>
          </div>

          {/* Session list */}
          <div className="max-h-80 space-y-0.5 overflow-y-auto p-1.5">
            {visibleSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-8">
                <MessageSquare
                  className="h-7 w-7 opacity-35"
                  style={{ color: "var(--foreground)" }}
                  aria-hidden="true"
                />
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--header-subtitle)" }}
                >
                  {query ? "没有匹配的历史标题" : filter === "favorites" ? "暂无收藏" : "暂无历史记录"}
                </p>
              </div>
            ) : (
              visibleSessions.map((session) => {
                const isActive = session.id === currentSessionId;
                const isConfirmingDelete = confirmDeleteId === session.id;
                return (
                  <div
                    key={session.id}
                    className={cn(
                      "history-row history-row-dropdown group/item relative flex w-full items-center rounded-xl text-left transition-[background-color,color] duration-150",
                      isActive
                        ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-text)]"
                        : "text-[var(--foreground)] hover:bg-[var(--sidebar-hover)]",
                    )}
                    data-active={isActive}
                    data-confirm-delete={isConfirmingDelete}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(session.id)}
                      className={cn(
                        "history-select min-w-0 flex-1 py-2.5 pl-3 text-left transition-[padding] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2",
                        isActive || isConfirmingDelete
                          ? "pr-20"
                          : "pr-3 group-hover/item:pr-20",
                      )}
                    >
                      <SessionTitle
                        title={session.title}
                        className={cn(
                          "block truncate text-sm",
                          isActive ? "font-semibold" : "font-medium",
                        )}
                      />
                      <p
                        className="mt-0.5 text-xs"
                        style={{ color: "var(--header-subtitle)" }}
                      >
                        {sessionContext(session)} ·{" "}
                        {relativeTime(session.updatedAt)} ·{" "}
                        {session.messages.length} 条消息
                      </p>
                    </button>

                    <div
                      className={cn(
                        "history-actions absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-lg p-1 transition-opacity duration-150",
                        isActive || isConfirmingDelete
                          ? "opacity-100"
                          : "opacity-0 group-hover/item:opacity-100 group-focus-within/item:opacity-100",
                      )}
                      style={{
                        backgroundColor: isActive
                          ? "var(--sidebar-active-bg)"
                          : "var(--surface-elevated)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={(event) => handleFavorite(event, session.id)}
                        disabled={!session.isFavorite && favoriteCount >= MAX_FAVORITE_SESSIONS}
                        className="shrink-0 rounded-lg p-1.5 transition-[background-color] duration-150 hover:bg-[var(--sidebar-hover)] disabled:cursor-not-allowed disabled:opacity-25"
                        aria-label={session.isFavorite ? `取消收藏${session.title}` : `收藏${session.title}`}
                        title={!session.isFavorite && favoriteCount >= MAX_FAVORITE_SESSIONS ? `收藏夹最多 ${MAX_FAVORITE_SESSIONS} 条` : undefined}
                      >
                        <Star
                          className="h-3.5 w-3.5"
                          fill={session.isFavorite ? "var(--accent)" : "none"}
                          style={{ color: session.isFavorite ? "var(--accent)" : "var(--fb-inactive-text)" }}
                        />
                      </button>

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={(event) => handleDelete(event, session.id)}
                        className={cn(
                          "shrink-0 rounded-lg transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2",
                          isConfirmingDelete
                            ? "px-2 py-1 text-xs font-semibold"
                            : "p-1.5 hover:bg-[var(--sidebar-hover)]",
                        )}
                        style={{
                          backgroundColor: isConfirmingDelete
                            ? "var(--hot-badge-bg)"
                            : "transparent",
                          color: isConfirmingDelete
                            ? "var(--hot-badge-text)"
                            : "var(--fb-inactive-text)",
                        }}
                        aria-label={isConfirmingDelete ? `确认删除${session.title}` : `删除${session.title}`}
                        title={isConfirmingDelete ? "再次点击确认删除" : "删除此对话"}
                      >
                        {isConfirmingDelete ? "删除" : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
