"use client";

import { getStoryChoiceReply } from "@/lib/story-choices";
import { ADVENTURE_PERSONA_ID, getLatestAdventure, getSelectedAdventureAction } from "@/lib/adventure";

import {
  useRef,
  useEffect,
  useLayoutEffect,
  useState,
  useCallback,
  useMemo,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  SquarePen,
  X,
  Search,
  AlertTriangle,
  PanelLeft,
  ChevronsLeft,
  ChevronRight,
  Settings2,
  Star,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardFooter,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { useChatPreferences } from "@/lib/use-chat-preferences";
import {
  getPersonaById,
  type Persona,
} from "@/lib/personas";
import { ChatHistory } from "@/components/chat-history";
import { ChatComposer, type ChatComposerImageFile } from "@/components/chat-composer";
import { ChatMessageItem } from "@/components/chat-message-item";
import { QuizSkeleton } from "@/components/quiz-skeleton";
import { AppSettings } from "@/components/app-settings";
import { PersonaSwitcher } from "@/components/persona-switcher";
import { PersonaMascot } from "@/components/persona-mascot";
import type { ResponseAction } from "@/components/response-actions";
import { useChatHistory, toStoredMessages } from "@/lib/use-chat-history";
import { getGeneratedSessionTitle, MAX_FAVORITE_SESSIONS } from "@/lib/chat-history";
import { CHAT_FONTS } from "@/lib/chat-typography";
import { isNextQuizPrompt, parseQuizCard, readQuizAnswers, type QuizAnswer } from "@/lib/quizzes";
import { getResponseActionContext, getResponseActions, getMoreResponseActions, isSubstantiveReply, isQuizGroupContext } from "@/lib/response-actions";
import {
  SEARCH_MODE_IDS,
  type SearchMode,
} from "@/lib/search-modes";
import type { ReplyLanguage } from "@/lib/reply-languages";
import { getGmt8Hour, getLocalizedOpening, getWelcomeGreeting } from "@/lib/persona-localization";
import { getClientChatErrorMessage } from "@/lib/chat-errors";
import "katex/dist/katex.min.css";

const chatTransport = new DefaultChatTransport({
  fetch: async (input, init) => {
    const response = await fetch(input, init);
    if (response.ok) return response;

    const rawMessage = await response.clone().text();
    const message = getClientChatErrorMessage(rawMessage, response.status);
    const headers = new Headers(response.headers);
    headers.set("Content-Type", "application/json; charset=utf-8");

    return new Response(JSON.stringify({ error: message }), {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
});

let cachedGreetingClock: { hour: number; seed: number } | null = null;
function subscribeToGreetingClock(onStoreChange: () => void) {
  const intervalId = window.setInterval(onStoreChange, 60_000);
  const handleVisibility = () => {
    if (document.visibilityState === "visible") onStoreChange();
  };
  document.addEventListener("visibilitychange", handleVisibility);
  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}
function getGreetingClockSnapshot() {
  const hour = getGmt8Hour();
  if (!cachedGreetingClock || cachedGreetingClock.hour !== hour) {
    cachedGreetingClock = {
      hour,
      seed: cachedGreetingClock?.seed ?? Math.floor(Math.random() * 12),
    };
  }
  return cachedGreetingClock;
}
const getServerGreetingClockSnapshot = () => null;
const ChatAdventure = dynamic(() => import("@/components/chat-adventure").then((module) => module.ChatAdventure), { ssr: false });

function createChatRequestBody(
  personaId: string,
  searchMode: SearchMode,
  userName?: string,
  replyLanguage: ReplyLanguage = "auto",
) {
  return {
    personaId,
    searchMode,
    replyLanguage,
    ...(userName?.trim() ? { userName: userName.trim() } : {}),
  };
}

export default function Home() {
  const { theme, setTheme, uiStyle, setUiStyle } = useTheme();
  const {
    personaId,
    searchMode,
    userAvatar,
    userName,
    chatFont,
    chatFontSize,
    setChatFont,
    setChatFontSize,
    setPersonaId,
    setSearchMode,
    replyLanguage,
    setReplyLanguage,
    setUserAvatar,
    setUserName,
  } = useChatPreferences();
  const messageListRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  const [composerResetKey, setComposerResetKey] = useState(0);
  // API 错误提示
  const [apiError, setApiError] = useState<string | null>(null);
  const [quizStage, setQuizStage] = useState<"generating" | "validating" | null>(null);
  const [activeRequestSearchMode, setActiveRequestSearchMode] = useState<SearchMode | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  // 侧边栏
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!sidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSidebarOpen(false);
      drawerTriggerRef.current?.focus();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);
  const [historySearch, setHistorySearch] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [personaSwitcherOpen, setPersonaSwitcherOpen] = useState(false);
  const [favoriteBurst, setFavoriteBurst] = useState(false);
  const favoriteBurstTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (favoriteBurstTimerRef.current) window.clearTimeout(favoriteBurstTimerRef.current);
  }, []);

  const currentPersona = getPersonaById(personaId);
  const opening = getLocalizedOpening(currentPersona, replyLanguage);
  const greetingClock = useSyncExternalStore(
    subscribeToGreetingClock,
    getGreetingClockSnapshot,
    getServerGreetingClockSnapshot,
  );
  const welcomeGreeting = getWelcomeGreeting({
    hour: greetingClock?.hour ?? null,
    userName,
    language: replyLanguage,
    seed: greetingClock?.seed ?? 0,
  });
  const CurrentPersonaIcon = currentPersona.icon;
  const defaultPlaceholder = opening.placeholder ?? opening.inputHint;

  // AI SDK 6 useChat - 默认连接到 /api/chat
  const { messages, sendMessage, regenerate, status, setMessages, stop } = useChat({
    transport: chatTransport,
    experimental_throttle: 50,
    onData: (part) => {
      if (part.type !== "data-quiz-status" || !part.data || typeof part.data !== "object" || !("stage" in part.data)) return;
      setQuizStage(part.data.stage === "generating" || part.data.stage === "validating" ? part.data.stage : null);
    },
    onFinish: () => {
      setQuizStage(null);
      setIsRegenerating(false);
    },
    onError: (error) => {
      if (process.env.NODE_ENV === "development") console.error("Chat reply failed", error);
      setQuizStage(null);
      setIsRegenerating(false);
      setApiError(getClientChatErrorMessage(error.message));
    },
  });

  const isLoading = status === "streaming" || status === "submitted";
  const lastAssistantId = messages.findLast(
    (message) => message.role === "assistant",
  )?.id;
  const adventure = useMemo(() => personaId === ADVENTURE_PERSONA_ID ? getLatestAdventure(messages) : undefined, [messages, personaId]);
  const adventureMessageIndex = adventure ? messages.findLastIndex(({ id }) => id === adventure.messageId) : -1;
  const adventureIsCurrent = adventureMessageIndex >= 0 && adventureMessageIndex === messages.length - 1;
  const adventureNeedsRetry = Boolean(adventure && !isLoading && !adventureIsCurrent && messages.at(-1)?.role === "assistant" &&
    getSelectedAdventureAction(messages[adventureMessageIndex + 1], adventure.update.updateDataModel.value));

  const chatStateRef = useRef({
    messages,
    isLoading,
    personaId,
    searchMode,
    userName,
    replyLanguage,
    lastAssistantId,
  });
  useLayoutEffect(() => {
    chatStateRef.current = {
      messages,
      isLoading,
      personaId,
      searchMode,
      userName,
      replyLanguage,
      lastAssistantId,
    };
  }, [messages, isLoading, personaId, searchMode, userName, replyLanguage, lastAssistantId]);

  // ── History ──
  const history = useChatHistory();
  const sessionIdRef = useRef<string>(crypto.randomUUID());
  const currentSession = history.sessions.find(
    (session) => session.id === history.currentSessionId,
  );
  const generatedSessionTitle = getGeneratedSessionTitle(currentSession);
  const favoriteSessionCount = history.sessions.filter(
    (session) => session.isFavorite,
  ).length;
  const favoriteButtonDisabled =
    !currentSession ||
    (!currentSession.isFavorite &&
      favoriteSessionCount >= MAX_FAVORITE_SESSIONS);

  // Keep the hook's currentSessionId in sync
  useEffect(() => {
    history.setCurrentSessionId(sessionIdRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save whenever messages change (only when not streaming)
  useEffect(() => {
    if (isLoading) return;
    if (messages.length === 0) return;
    history.saveSession(
      sessionIdRef.current,
      toStoredMessages(messages),
      { personaId, searchMode },
    );
    void history.summarizeSession(sessionIdRef.current, replyLanguage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, isLoading, personaId, searchMode, replyLanguage]);

  // 复制状态管理
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
  }, []);

  // 复制消息内容
  const handleCopy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copiedTimerRef.current = null;
      }, 2000);
    } catch (err) {
      console.error("复制失败:", err);
    }
  }, []);

  // 处理人设选择
  const handlePersonaSelect = useCallback(
    (persona: Persona) => {
      if (persona.id === personaId) return;
      // 切换人设前保存当前对话
      if (messages.length > 0) {
        history.saveSession(
          sessionIdRef.current,
          toStoredMessages(messages),
          { personaId, searchMode },
        );
        const newId = crypto.randomUUID();
        sessionIdRef.current = newId;
        history.setCurrentSessionId(newId);
        shouldAutoScrollRef.current = true;
        setIsRegenerating(false);
        setMessages([]);
        setComposerResetKey((k) => k + 1);
      }
      setPersonaId(persona.id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [messages, personaId, searchMode, setMessages],
  );

  // 处理题目提交
  const handleQuizSubmit = useCallback(
    (messageId: string, answer: QuizAnswer) => {
      if (chatStateRef.current.isLoading) return;
      const quiz = parseQuizCard(answer.raw);
      if (!quiz || readQuizAnswers({ quizAnswers: [answer] }).length !== 1) return;
      setMessages((current) => {
        const message = current.find((item) => item.id === messageId);
        if (!message || message.role !== "assistant") return current;
        const answers = readQuizAnswers(message.metadata);
        if (answers.length >= 8 || answers.some((item) => item.key === answer.key && item.raw === answer.raw)) return current;
        const metadata = typeof message.metadata === "object" && message.metadata !== null ? message.metadata : {};
        return current.map((item) => item.id === messageId ? { ...item, metadata: { ...metadata, quizAnswers: [...answers.filter((item) => item.key !== answer.key), answer] } } : item);
      });
    },
    [setMessages],
  );

  const handleQuickPrompt = useCallback(
    (prompt: string) => {
      const state = chatStateRef.current;
      if (state.isLoading) return;
      shouldAutoScrollRef.current = true;
      setApiError(null);
      setIsRegenerating(false);
      setActiveRequestSearchMode(state.searchMode);
      sendMessage(
        { text: prompt },
        {
          body: createChatRequestBody(
            state.personaId,
            state.searchMode,
            state.userName,
            state.replyLanguage,
          ),
        },
      );
    },
    [sendMessage],
  );

  const handleResponseAction = useCallback(
    (actionId: ResponseAction) => {
      const state = chatStateRef.current;
      if (state.isLoading) return;
      const context = getResponseActionContext(state.messages, state.lastAssistantId ?? "");
      const action = [
        ...getResponseActions(
          context,
          isQuizGroupContext(state.messages, state.lastAssistantId ?? ""),
          state.personaId,
          isSubstantiveReply(state.messages.find((message) => message.id === state.lastAssistantId)),
        ),
        ...getMoreResponseActions(context, state.personaId),
      ].find((item) => item.id === actionId);
      if (!action) return;
      const requestSearchMode = actionId === "verify" ? "always" : state.searchMode;
      shouldAutoScrollRef.current = true;
      setApiError(null);
      setIsRegenerating(false);
      setActiveRequestSearchMode(requestSearchMode);
      sendMessage(
        { text: action.prompt },
        {
          body: createChatRequestBody(
            state.personaId,
            requestSearchMode,
            state.userName,
            state.replyLanguage,
          ),
        },
      );
    },
    [sendMessage],
  );

  const scrollToBottom = useCallback(() => {
    const list = messageListRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
    lastScrollTopRef.current = list.scrollTop;
  }, []);

  const handleMessageListScroll = useCallback(() => {
    const list = messageListRef.current;
    if (!list) return;
    const distanceFromBottom = list.scrollHeight - list.scrollTop - list.clientHeight;
    if (distanceFromBottom <= 32) {
      shouldAutoScrollRef.current = true;
    } else if (list.scrollTop < lastScrollTopRef.current - 4) {
      shouldAutoScrollRef.current = false;
    }
    lastScrollTopRef.current = list.scrollTop;
  }, []);

  const handleMessageListWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    if (event.deltaY >= 0) return;
    const list = messageListRef.current;
    if (!list || list.scrollHeight <= list.clientHeight + 2) return;
    shouldAutoScrollRef.current = false;
  }, []);

  const handleAutoScrollToBottom = useCallback(() => {
    if (shouldAutoScrollRef.current) scrollToBottom();
  }, [scrollToBottom]);

  const handleNewConversation = () => {
    if (isLoading) return;

    // Save current non-empty conversation before resetting
    if (messages.length > 0) {
      history.saveSession(
        sessionIdRef.current,
        toStoredMessages(messages),
        { personaId, searchMode },
      );
    }
    // Generate new session id
    const newId = crypto.randomUUID();
    sessionIdRef.current = newId;
    history.setCurrentSessionId(newId);
    shouldAutoScrollRef.current = true;
    setIsRegenerating(false);
    setMessages([]);
    setComposerResetKey((k) => k + 1);
    setApiError(null);
    setActiveRequestSearchMode(null);
    setSidebarOpen(false);
    setSettingsOpen(false);
  };

  const handleDeleteSession = (id: string) => {
    history.deleteSession(id);
    if (sessionIdRef.current !== id) return;

    // Discard the active conversation without running resetConversation's save.
    void stop();
    const newId = crypto.randomUUID();
    sessionIdRef.current = newId;
    history.setCurrentSessionId(newId);
    shouldAutoScrollRef.current = true;
    setIsRegenerating(false);
    setMessages([]);
    setComposerResetKey((k) => k + 1);
    setApiError(null);
    setActiveRequestSearchMode(null);
  };

  // Restore a conversation from history
  const handleRestoreSession = useCallback(
    (id: string) => {
      // Save current first
      if (messages.length > 0) {
        history.saveSession(
          sessionIdRef.current,
          toStoredMessages(messages),
          { personaId, searchMode },
        );
      }
      const restored = history.loadSession(id);
      if (!restored) return;
      sessionIdRef.current = id;
      history.setCurrentSessionId(id);
      const restoredPersonaId = getPersonaById(restored.personaId).id;
      shouldAutoScrollRef.current = true;
      setIsRegenerating(false);
      setPersonaId(restoredPersonaId);
      setSearchMode(restored.searchMode);
      setMessages(restored.messages);
      setComposerResetKey((k) => k + 1);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [messages, personaId, searchMode, setMessages],
  );

  // 重新生成最后一条 AI 回复
  const handleRegenerate = useCallback(() => {
    const state = chatStateRef.current;
    const lastAssistant = state.messages.findLast((message) => message.role === "assistant");
    if (!lastAssistant) return;

    // AI SDK 会复用原始用户消息，包含其中的图片 parts。
    shouldAutoScrollRef.current = true;
    setApiError(null);
    setIsRegenerating(true);
    setActiveRequestSearchMode(state.searchMode);
    regenerate({
      messageId: lastAssistant.id,
      body: createChatRequestBody(
        state.personaId,
        state.searchMode,
        state.userName,
        state.replyLanguage,
      ),
    });
  }, [regenerate]);

  useLayoutEffect(() => {
    if (!settingsOpen && shouldAutoScrollRef.current) {
      scrollToBottom();
    }
  }, [messages, apiError, quizStage, isLoading, settingsOpen, scrollToBottom]);

  const handleCycleSearchMode = useCallback(() => {
    const currentIndex = SEARCH_MODE_IDS.indexOf(searchMode);
    const nextMode = SEARCH_MODE_IDS[(currentIndex + 1) % SEARCH_MODE_IDS.length];
    setSearchMode(nextMode);
  }, [searchMode, setSearchMode]);

  const handleStop = useCallback(() => {
    setQuizStage(null);
    setIsRegenerating(false);
    void stop();
  }, [stop]);

  const handleComposerSend = useCallback(
    ({ text, files }: { text: string; files: ChatComposerImageFile[] }) => {
      const state = chatStateRef.current;
      if (state.isLoading) return;
      shouldAutoScrollRef.current = true;
      setApiError(null);
      setIsRegenerating(false);
      setActiveRequestSearchMode(state.searchMode);
      sendMessage(
        {
          text,
          files,
        },
        {
          body: createChatRequestBody(
            state.personaId,
            state.searchMode,
            state.userName,
            state.replyLanguage,
          ),
        },
      );
    },
    [sendMessage],
  );

  const isEmptyConversation = messages.length === 0;

  const sidebarToggleButtons = (
    <>
      {/* 手机与平板竖屏：打开抽屉导航 */}
      <Button
        ref={drawerTriggerRef}
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setSidebarOpen((v) => !v)}
        aria-label={sidebarOpen ? "收起对话导航" : "打开对话导航"}
        aria-expanded={sidebarOpen}
        aria-controls="chat-sidebar"
        className="h-9 w-9 shrink-0 rounded-xl text-[var(--header-subtitle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--header-text)] lg:hidden"
      >
        <PanelLeft aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </Button>
      {/* 桌面端仅在侧边栏收起时显示展开按钮 */}
      {desktopSidebarCollapsed ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="展开对话导航"
          aria-expanded={false}
          aria-controls="chat-sidebar"
          title="展开侧边栏"
          onClick={() => setDesktopSidebarCollapsed(false)}
          className="hidden h-9 w-9 shrink-0 rounded-xl text-[var(--header-subtitle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--header-text)] lg:inline-flex lg:any-pointer-coarse:h-10 lg:any-pointer-coarse:w-10"
        >
          <PanelLeft aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </Button>
      ) : null}
    </>
  );

  const composerForm = (
    <ChatComposer
      key={composerResetKey}
      isLoading={isLoading}
      searchMode={searchMode}
      defaultPlaceholder={defaultPlaceholder}
      onCycleSearchMode={handleCycleSearchMode}
      onStop={handleStop}
      onSend={handleComposerSend}
    />
  );

  return (
    <main
      className="chat-app-root relative flex h-dvh min-h-dvh w-full overflow-hidden"
      style={{ backgroundColor: "var(--page-bg)" }}
    >
      <div className="chat-layout-frame flex h-full w-full min-w-0">
        {/* ── 左侧边栏 ── */}

        {/* 移动端 / 平板竖屏遮罩 */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="关闭侧边栏遮罩"
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px] lg:hidden"
            onClick={() => { setSidebarOpen(false); drawerTriggerRef.current?.focus(); }}
          />
        )}

        <aside
          id="chat-sidebar"
          aria-label="对话导航"
          className={cn(
            // 手机 & 平板竖屏：固定定位抽屉；iPad 横屏及以上（>= 1024px）：常驻侧边栏
            "fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-3 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] transition-transform duration-200",
            "lg:static lg:z-auto lg:w-[252px] lg:shrink-0 lg:translate-x-0 lg:visible lg:px-3.5 lg:py-4",
            sidebarOpen ? "visible translate-x-0 shadow-[var(--shadow-modal)] lg:shadow-none" : "invisible -translate-x-full",
            desktopSidebarCollapsed && "lg:hidden",
          )}
          style={{
            backgroundColor: "var(--sidebar-bg)",
          }}
        >
          {/* Logo */}
          <div className="flex items-center gap-2.5 px-1.5 pb-1 pt-0.5">
            <Image
              src="/icon-192.png"
              alt="聊聊机"
              width={36}
              height={36}
              className="size-9 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-bold leading-tight tracking-tight" style={{ color: "var(--foreground)" }}>聊聊机</p>
              <p className="truncate text-xs font-medium leading-tight" style={{ color: "var(--header-subtitle)" }}>青少年探索伙伴</p>
            </div>
            <button
              type="button"
              aria-label="关闭侧边栏"
              onClick={() => { setSidebarOpen(false); drawerTriggerRef.current?.focus(); }}
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors duration-150 hover:bg-[var(--sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] lg:hidden"
              style={{ color: "var(--header-subtitle)" }}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="收起对话导航"
              aria-expanded={!desktopSidebarCollapsed}
              aria-controls="chat-sidebar"
              title="收起侧边栏"
              onClick={() => setDesktopSidebarCollapsed(true)}
              className="ml-auto hidden h-8 w-8 items-center justify-center rounded-xl transition-colors duration-150 hover:bg-[var(--sidebar-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] lg:inline-flex"
              style={{ color: "var(--header-subtitle)" }}
            >
              <ChevronsLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>

          {/* 新对话按钮 */}
          <Button
            type="button"
            onClick={handleNewConversation}
            disabled={isLoading}
            className="h-10 w-full justify-center gap-2 rounded-full font-semibold"
          >
            <SquarePen aria-hidden="true" className="h-4 w-4" />
            <span className="text-sm font-semibold">新对话</span>
          </Button>

          {/* 搜索历史标题 */}
          <div
            className="classic-input-wrap flex items-center gap-2 rounded-xl border px-3 transition-[border-color,box-shadow] duration-150 focus-within:ring-2 focus-within:ring-[var(--composer-ring)]"
            style={{
              backgroundColor: "var(--surface-elevated)",
              borderColor: "var(--divider)",
              color: "var(--foreground)",
            }}
          >
            <Search aria-hidden="true" className="h-4 w-4 shrink-0" style={{ color: "var(--input-placeholder)" }} />
            <input
              type="search"
              aria-label="搜索历史标题"
              placeholder="搜索历史标题"
              value={historySearch}
              onChange={(event) => setHistorySearch(event.target.value)}
              className="h-9 min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-[var(--input-placeholder)] md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
            />
            {historySearch ? (
              <button
                type="button"
                onClick={() => setHistorySearch("")}
                aria-label="清除历史搜索"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors duration-150 hover:bg-[var(--sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)]"
                style={{ color: "var(--header-subtitle)" }}
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* 历史记录 */}
          <div className="flex-1 min-h-0 flex flex-col">
            <ChatHistory
              sessions={history.sessions}
              searchQuery={historySearch}
              currentSessionId={history.currentSessionId}
              onSelect={(id) => { handleRestoreSession(id); setSidebarOpen(false); setSettingsOpen(false); }}
              onDelete={handleDeleteSession}
              onToggleFavorite={history.toggleFavorite}
              variant="sidebar"
            />
          </div>

          {/* 统一设置入口 */}
          <button
            type="button"
            onClick={() => { setSettingsOpen(true); setSidebarOpen(false); }}
            disabled={isLoading}
            className="inline-flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-[background-color,transform] duration-150 hover:bg-[var(--sidebar-hover)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ color: "var(--foreground)" }}
          >
            <Settings2 aria-hidden="true" className="h-4 w-4 shrink-0" style={{ color: "var(--header-subtitle)" }} />
            <span>设置</span>
          </button>
        </aside>

        {/* ── 主聊天区域 ── */}
        {settingsOpen ? (
          <AppSettings
            open={settingsOpen}
            searchMode={searchMode}
            replyLanguage={replyLanguage}
            onReplyLanguageChange={setReplyLanguage}
            theme={theme}
            uiStyle={uiStyle}
            userAvatar={userAvatar}
            userName={userName}
            chatFont={chatFont}
            chatFontSize={chatFontSize}
            onChatFontChange={setChatFont}
            onChatFontSizeChange={setChatFontSize}
            onOpenChange={setSettingsOpen}
            onSearchModeChange={setSearchMode}
            onThemeChange={setTheme}
            onUiStyleChange={setUiStyle}
            onUserAvatarChange={setUserAvatar}
            onUserNameChange={setUserName}
          />
        ) : (
        <Card
          className="chat-shell flex h-full min-w-0 flex-1 flex-col rounded-none border-0"
          style={{
            backgroundColor: "var(--surface-canvas)",
            boxShadow: "var(--chat-shell-shadow)",
            "--chat-font": CHAT_FONTS[chatFont].family,
            "--chat-font-size": `${chatFontSize}px`,
          } as CSSProperties}
        >
          {isEmptyConversation ? (
            <>
              {/* 启动页：无边界通透顶栏 */}
              <CardHeader
                className="chat-header rounded-none border-0 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 sm:pt-4"
                style={{
                  backgroundColor: "var(--header-bg)",
                  color: "var(--header-text)",
                }}
              >
                <div className="flex items-center gap-2">
                  {sidebarToggleButtons}
                  <button
                    type="button"
                    onClick={() => setPersonaSwitcherOpen(true)}
                    disabled={isLoading}
                    aria-label={`切换人设，当前：${currentPersona.name}`}
                    aria-haspopup="dialog"
                    aria-expanded={personaSwitcherOpen}
                    className="classic-btn classic-btn-new group inline-flex min-w-0 items-center gap-2 rounded-full px-3 py-1.5 text-left transition-[filter,transform] duration-150 hover:brightness-[0.97] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--header-text)",
                    }}
                  >
                    <CurrentPersonaIcon
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0"
                      style={{ color: `var(${currentPersona.colorVar}-icon)` }}
                    />
                    <span className="truncate text-sm font-semibold">
                      {currentPersona.name}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </button>
                </div>
              </CardHeader>

              {/* 启动页：居中主舞台与中央浮动输入框 */}
              <CardContent
                ref={messageListRef}
                className="min-h-0 flex-1 overflow-y-auto p-0"
                style={{ backgroundColor: "var(--surface-canvas)" }}
              >
                <div className="flex min-h-full flex-col items-center justify-center px-4 pb-10 pt-2 text-center sm:px-6">
                  <PersonaMascot personaId={currentPersona.id} />

                  <h1
                    className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl"
                    style={{ color: "var(--header-text)" }}
                  >
                    {welcomeGreeting}
                  </h1>

                  {/* 中央浮动输入框 */}
                  <div className="mt-6 w-full max-w-[660px] text-left">
                    {composerForm}
                  </div>

                  {/* 快捷话题卡片 */}
                  <p
                    className="mt-6 text-xs font-medium"
                    style={{ color: "var(--header-subtitle)" }}
                  >
                    不知道从哪开始？点一张试试
                  </p>
                  <div className="mt-3 grid w-full max-w-[740px] grid-cols-2 gap-3 md:grid-cols-4">
                    {opening.quickPrompts.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => handleQuickPrompt(item.prompt)}
                          disabled={isLoading}
                          className="classic-prompt-card flex min-w-0 flex-col items-start gap-2.5 rounded-[18px] border-0 p-4 text-left transition-[transform,filter] duration-150 hover:-translate-y-0.5 hover:brightness-[0.98] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
                          style={{
                            backgroundColor: `var(${item.colorVar})`,
                            color: "var(--prompt-card-text)",
                          }}
                        >
                          <span
                            className="classic-prompt-icon inline-flex h-9 w-9 items-center justify-center rounded-xl"
                            style={{ backgroundColor: "var(--prompt-card-icon-bg)" }}
                          >
                            <Icon
                              aria-hidden="true"
                              className="h-5 w-5"
                              style={{ color: `var(${item.colorVar}-icon)` }}
                            />
                          </span>
                          <span className="max-w-full break-words text-sm font-semibold leading-snug">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <>
              {/* 对话页：柔和无缝顶栏 */}
              <CardHeader
                className="chat-header rounded-none border-b px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:px-5 md:py-3"
                style={{
                  borderColor: "var(--divider)",
                  backgroundColor: "var(--header-bg)",
                  color: "var(--header-text)",
                }}
              >
                <div className="flex min-h-10 items-center gap-2 sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                    {sidebarToggleButtons}

                    {generatedSessionTitle ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setPersonaSwitcherOpen(true)}
                          disabled={isLoading}
                          aria-label={`切换人设，当前：${currentPersona.name}`}
                          title={`当前人设：${currentPersona.name}（点击切换）`}
                          aria-haspopup="dialog"
                          aria-expanded={personaSwitcherOpen}
                          className="classic-btn-sm inline-flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-[filter,transform] duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 md:any-pointer-coarse:h-10 md:any-pointer-coarse:w-10"
                          style={{
                            backgroundColor: `var(${currentPersona.colorVar})`,
                          }}
                        >
                          <CurrentPersonaIcon
                            aria-hidden="true"
                            className="h-4 w-4"
                            style={{ color: `var(${currentPersona.colorVar}-icon)` }}
                          />
                        </button>
                        <h1
                          className="min-w-0 flex-1 truncate text-sm font-semibold leading-tight tracking-tight sm:text-base"
                          style={{ color: "var(--header-text)" }}
                          title={generatedSessionTitle}
                        >
                          {generatedSessionTitle}
                        </h1>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPersonaSwitcherOpen(true)}
                        disabled={isLoading}
                        aria-label={`切换人设，当前：${currentPersona.name}`}
                        aria-haspopup="dialog"
                        aria-expanded={personaSwitcherOpen}
                        className="group flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1 text-left transition-colors duration-150 hover:bg-[var(--surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span
                          className="classic-prompt-icon inline-flex shrink-0 items-center justify-center rounded-xl p-2"
                          style={{
                            backgroundColor: `var(${currentPersona.colorVar})`,
                          }}
                        >
                          <CurrentPersonaIcon
                            aria-hidden="true"
                            className="h-4 w-4"
                            style={{ color: `var(${currentPersona.colorVar}-icon)` }}
                          />
                        </span>
                        <span className="min-w-0">
                          <span
                            className="block truncate text-base font-semibold leading-tight tracking-tight"
                            style={{ color: "var(--header-text)" }}
                          >
                            {currentPersona.name}
                          </span>
                          <span
                            className="block truncate text-xs font-medium leading-tight"
                            style={{ color: "var(--header-subtitle)" }}
                          >
                            {currentPersona.subtitle}
                          </span>
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className="hidden h-4 w-4 shrink-0 opacity-50 transition-transform duration-150 group-hover:translate-x-0.5 sm:block"
                        />
                      </button>
                    )}
                  </div>

                  <Button
                    type="button"
                    onClick={handleNewConversation}
                    disabled={isLoading}
                    aria-label="新对话"
                    title="新对话"
                    className={cn(
                      "classic-btn-new h-9 w-9 shrink-0 rounded-full p-0 text-xs font-semibold sm:w-auto sm:gap-1.5 sm:px-3.5 md:any-pointer-coarse:h-10",
                      desktopSidebarCollapsed ? "inline-flex" : "inline-flex lg:hidden",
                    )}
                  >
                    <SquarePen aria-hidden="true" className="size-4 shrink-0" />
                    <span className="hidden sm:inline">新对话</span>
                  </Button>

                  <button
                    type="button"
                    data-burst={favoriteBurst || undefined}
                    data-favorited={currentSession?.isFavorite || undefined}
                    onClick={() => {
                      if (!currentSession) return;
                      const nextIsFavorite = !currentSession.isFavorite;
                      history.toggleFavorite(currentSession.id);
                      if (favoriteBurstTimerRef.current) {
                        window.clearTimeout(favoriteBurstTimerRef.current);
                        favoriteBurstTimerRef.current = null;
                      }
                      if (nextIsFavorite) {
                        setFavoriteBurst(false);
                        requestAnimationFrame(() => setFavoriteBurst(true));
                        favoriteBurstTimerRef.current = window.setTimeout(() => {
                          setFavoriteBurst(false);
                          favoriteBurstTimerRef.current = null;
                        }, 600);
                      } else {
                        setFavoriteBurst(false);
                      }
                    }}
                    disabled={favoriteButtonDisabled}
                    className="favorite-btn relative inline-flex h-9 min-w-9 shrink-0 items-center justify-center overflow-visible rounded-full border-0 px-2.5 py-1.5 text-xs font-semibold transition-[transform,background-color,color,filter] duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-35 md:any-pointer-coarse:h-10 md:any-pointer-coarse:min-w-10"
                    style={{
                      backgroundColor: currentSession?.isFavorite
                        ? "var(--accent-soft)"
                        : "var(--surface-subtle)",
                      color: currentSession?.isFavorite
                        ? "var(--accent)"
                        : "var(--header-subtitle)",
                    }}
                    aria-label={currentSession?.isFavorite ? "取消收藏当前对话" : "收藏当前对话"}
                    title={
                      !currentSession
                        ? "发送消息后可收藏"
                        : favoriteButtonDisabled
                          ? `收藏夹最多 ${MAX_FAVORITE_SESSIONS} 条`
                          : currentSession.isFavorite
                            ? "取消收藏当前对话"
                            : "收藏当前对话"
                    }
                  >
                    <span className="relative inline-flex shrink-0 items-center justify-center">
                      <Star
                        aria-hidden="true"
                        className="favorite-star-icon h-4 w-4"
                        fill={currentSession?.isFavorite ? "currentColor" : "none"}
                      />
                      {favoriteBurst ? (
                        <span className="favorite-sparkles" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                          <span />
                          <span />
                          <span />
                        </span>
                      ) : null}
                    </span>
                    <span className="favorite-label-wrap">
                      <span className="pr-0.5">
                        {currentSession?.isFavorite ? "已收藏" : "收藏"}
                      </span>
                    </span>
                  </button>
                </div>
              </CardHeader>

              {/* 对话消息流 */}
              <CardContent
                ref={messageListRef}
                onScroll={handleMessageListScroll}
                onWheel={handleMessageListWheel}
                className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4 [overflow-anchor:none] sm:px-5 md:py-6"
                style={{ backgroundColor: "var(--surface-canvas)" }}
              >
                {messages.map((message, index) => {
                  // Keep the continuation instruction in model context and saved history,
                  // while the conversation goes straight from the button to the next quiz.
                  if (message.role === "user" && message.parts.length === 1 &&
                    message.parts[0].type === "text" && isNextQuizPrompt(message.parts[0].text)) return null;
                  const isLastAssistant = message.id === lastAssistantId;
                  const isLastMessage = index === messages.length - 1;
                  const isActiveAssistant = isLastAssistant && isLastMessage;
                  return (
                    <ChatMessageItem
                      key={message.id}
                      message={message}
                      isLoading={isLoading}
                      isLastAssistant={isLastAssistant}
                      isLastMessage={isLastMessage}
                      isRegenerating={isRegenerating && isLoading && isActiveAssistant}
                      pendingQuiz={isLoading && isActiveAssistant ? quizStage : null}
                      storyChoiceReply={getStoryChoiceReply(messages, message.id)}
                      responseActionContext={getResponseActionContext(messages, message.id)}
                      isQuizGroup={isQuizGroupContext(messages, message.id)}
                      personaId={personaId}
                      userAvatar={userAvatar}
                      isCopied={copiedId === message.id}
                      onQuickPrompt={handleQuickPrompt}
                      onQuizSubmit={handleQuizSubmit}
                      onResponseAction={handleResponseAction}
                      onRegenerate={handleRegenerate}
                      onCopy={handleCopy}
                      onMediaLoad={handleAutoScrollToBottom}
                    />
                  );
                })}
                {isLoading &&
                  (() => {
                    const lastMsg = messages[messages.length - 1];
                    if (quizStage) {
                      if (lastMsg?.role === "assistant") return null;
                      return (
                        <div className="mx-auto flex w-full max-w-[820px] justify-start">
                          <div className="flex w-full max-w-[820px] min-w-0 flex-col items-start gap-1.5 md:flex-row md:gap-2.5">
                            <div
                              role="img"
                              aria-label="聊聊机头像"
                              className="classic-avatar flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-0 bg-cover bg-center md:sticky md:top-2 md:h-8 md:w-8"
                              style={{ backgroundColor: "var(--ai-avatar-bg)" }}
                            >
                              <Image
                                src="/icon-192.png"
                                alt=""
                                width={32}
                                height={32}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 w-full">
                              <QuizSkeleton stage={quizStage} />
                            </div>
                          </div>
                        </div>
                      );
                    }
                    const isToolSearching =
                      lastMsg?.role === "assistant" &&
                      lastMsg.parts.some(
                        (p) =>
                          p.type.startsWith("tool-") &&
                          "state" in p &&
                          p.state !== "done" &&
                          p.state !== "output-available",
                      );
                    const hasNoText =
                      !lastMsg ||
                      lastMsg.role !== "assistant" ||
                      !lastMsg.parts.some(
                        (p) => p.type === "text" && p.text.length > 0,
                      );
                    const isSearching =
                      isToolSearching ||
                      (hasNoText && activeRequestSearchMode === "always");

                    if (!isSearching && !hasNoText) return null;

                    return (
                      <div className="mx-auto flex w-full max-w-[820px] justify-start">
                        <div className="flex items-center gap-2.5">
                          <div
                            role="img"
                            aria-label={isSearching ? "联网搜索图标" : "聊聊机头像"}
                            className={cn(
                              "classic-avatar relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-0 bg-cover bg-center md:h-8 md:w-8",
                              isSearching && "status-icon-search",
                            )}
                            style={{
                              backgroundColor: isSearching
                                ? "var(--loading-search-avatar)"
                                : "var(--ai-avatar-bg)",
                            }}
                          >
                            {isSearching ? (
                              <Search className="relative z-10 h-4 w-4 text-white" />
                            ) : (
                              <Image
                                src="/icon-192.png"
                                alt=""
                                width={32}
                                height={32}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div
                            className="classic-bubble rounded-[20px] rounded-tl-[6px] border-0 px-4 py-2.5"
                            style={{
                              backgroundColor: isSearching
                                ? "var(--loading-search-bg)"
                                : "var(--loading-bg)",
                              color: "var(--foreground)",
                            }}
                          >
                            <span className="inline-flex items-center gap-2.5 text-sm font-semibold" role="status" aria-live="polite">
                              {!isSearching ? (
                                <span className="status-trailing-dots" aria-hidden="true">
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                </span>
                              ) : null}
                              {isSearching ? "联网搜索中" : "思考中"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                {apiError ? (
                  <div className="mx-auto flex w-full max-w-[820px] justify-start" role="alert" aria-live="assertive">
                    <div className="flex w-full max-w-xl items-start gap-2.5">
                      <div
                        className="classic-avatar flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-0"
                        style={{
                          backgroundColor: "var(--hot-badge-bg)",
                          color: "var(--hot-badge-text)",
                        }}
                      >
                        <AlertTriangle aria-hidden="true" className="h-4 w-4" />
                      </div>
                      <div
                        className="classic-bubble relative flex-1 rounded-[20px] rounded-tl-[6px] border-0 py-3.5 pl-4 pr-11"
                        style={{
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--foreground)",
                        }}
                      >
                        <p className="text-sm font-semibold">这次没有回复成功</p>
                        <p className="mt-1 text-sm leading-6 opacity-85">{apiError}</p>
                        <button
                          type="button"
                          onClick={() => setApiError(null)}
                          className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg border-0 transition-colors duration-150 hover:bg-[var(--sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)]"
                          style={{ color: "var(--foreground)" }}
                          aria-label="关闭错误提示"
                        >
                          <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
                {adventure && (!adventure.update.updateDataModel.value.ended || adventure.messageId === lastAssistantId) && (
                  <div className="mx-auto flex w-full max-w-[820px] md:pl-10">
                    <ChatAdventure
                      key={history.currentSessionId}
                      update={adventure.update}
                      messageId={adventure.messageId}
                      disabled={isLoading || !adventureIsCurrent}
                      awaitingUpdate={isLoading && !adventureIsCurrent}
                      onRetry={adventureNeedsRetry ? handleRegenerate : undefined}
                      onChoose={handleQuickPrompt}
                      onMount={handleAutoScrollToBottom}
                    />
                  </div>
                )}
              </CardContent>

              {/* 对话页底部浮动输入框 */}
              <CardFooter
                className="rounded-none border-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-5 md:pb-4"
                style={{ backgroundColor: "var(--surface-canvas)" }}
              >
                <div className="mx-auto flex w-full max-w-[820px] flex-col">
                  {composerForm}
                </div>
              </CardFooter>
            </>
          )}
        </Card>
        )}
      </div>
      <PersonaSwitcher
        open={personaSwitcherOpen}
        personaId={personaId}
        hasActiveConversation={messages.length > 0}
        onOpenChange={setPersonaSwitcherOpen}
        onPersonaChange={handlePersonaSelect}
      />
      <div
        className="phone-landscape-guard"
        role="dialog"
        aria-modal="true"
        aria-label="请竖屏使用聊聊机"
      >
        <div
          className="flex max-w-xs flex-col items-center gap-3 rounded-2xl border-0 px-6 py-5 text-center"
          style={{
            backgroundColor: "var(--surface-elevated)",
            color: "var(--foreground)",
            boxShadow: "var(--shadow-modal)",
          }}
        >
          <span
            className="grid h-12 w-12 place-items-center rounded-2xl border-0"
            style={{
              backgroundColor: "var(--blob-bg)",
              color: "var(--accent)",
            }}
          >
            <Smartphone aria-hidden="true" className="h-6 w-6" />
          </span>
          <p className="text-base font-bold">请竖屏使用聊聊机</p>
          <p className="text-xs font-medium opacity-75">
            把手机竖过来，对话和输入更顺手
          </p>
        </div>
      </div>
    </main>
  );
}
