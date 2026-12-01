"use client";

import { getStoryChoiceReply } from "@/lib/story-choices";
import { ADVENTURE_PERSONA_ID, getLatestAdventure, getSelectedAdventureAction } from "@/lib/adventure";
import { QuizSkeleton } from "@/components/quiz-skeleton";

import {
  useRef,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { MAX_INPUT_LENGTH } from "@/lib/constants";
import {
  Send,
  Square,
  Copy,
  Check,
  User as UserIcon,
  SquarePen,
  ImagePlus,
  X,
  Mic,
  MicOff,
  Search,
  Globe2,
  Radio,
  WifiOff,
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
import { MarkdownContent } from "@/components/markdown-content";
import { AppSettings } from "@/components/app-settings";
import { PersonaSwitcher } from "@/components/persona-switcher";
import { PersonaMascot } from "@/components/persona-mascot";
import {
  ResponseActions,
  type ResponseAction,
} from "@/components/response-actions";
import { SourceList } from "@/components/source-list";
import { useChatHistory, toStoredMessages } from "@/lib/use-chat-history";
import { getGeneratedSessionTitle, MAX_FAVORITE_SESSIONS } from "@/lib/chat-history";
import { CHAT_FONTS } from "@/lib/chat-typography";
import { isNextQuizPrompt, parseQuizCard, readQuizAnswers, type QuizAnswer } from "@/lib/quizzes";
import { getResponseActionContext, getResponseActions, getMoreResponseActions, isSubstantiveReply, isQuizGroupContext } from "@/lib/response-actions";
import {
  getSearchMode,
  SEARCH_MODE_IDS,
  type SearchMode,
} from "@/lib/search-modes";
import type { ReplyLanguage } from "@/lib/reply-languages";
import { getGmt8Hour, getLocalizedOpening, getWelcomeGreeting } from "@/lib/persona-localization";
import { getClientChatErrorMessage } from "@/lib/chat-errors";
import { getMessageLayout } from "@/lib/message-layout";
import { ReplyFollowUpProvider } from "@/components/reply-follow-up";
import "katex/dist/katex.min.css";

// SpeechRecognition 类型声明
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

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
const subscribeToBrowserCapability = () => () => undefined;
const getSpeechSupportSnapshot = () =>
  "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
const getServerSpeechSupportSnapshot = () => false;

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

const SEARCH_MODE_ICONS = {
  auto: Radio,
  always: Globe2,
  off: WifiOff,
} as const;

function getMessageText(parts: UIMessage["parts"]): string {
  return parts
    .filter(
      (part): part is { type: "text"; text: string } => part.type === "text",
    )
    .map((part) => part.text)
    .join("");
}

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [inputValue, setInputValue] = useState("");
  // 图片上传状态：存储 base64 数据 URL
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  // API 错误提示
  const [apiError, setApiError] = useState<string | null>(null);
  const [quizStage, setQuizStage] = useState<"generating" | "validating" | null>(null);
  const [activeRequestSearchMode, setActiveRequestSearchMode] = useState<SearchMode | null>(null);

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
  const currentSearchMode = getSearchMode(searchMode);
  const CurrentSearchModeIcon = SEARCH_MODE_ICONS[searchMode];
  const hasDraft = Boolean(inputValue.trim() || pendingImages.length > 0);
  const inputPlaceholder =
    pendingImages.length > 0
      ? "添加说明，或直接发送图片…"
      : opening.placeholder ?? opening.inputHint;

  // AI SDK 6 useChat - 默认连接到 /api/chat
  const { messages, sendMessage, regenerate, status, setMessages, stop } = useChat({
    transport: chatTransport,
    onData: (part) => {
      if (part.type !== "data-quiz-status" || !part.data || typeof part.data !== "object" || !("stage" in part.data)) return;
      setQuizStage(part.data.stage === "generating" || part.data.stage === "validating" ? part.data.stage : null);
    },
    onFinish: () => setQuizStage(null),
    onError: (error) => {
      if (process.env.NODE_ENV === "development") console.error("Chat reply failed", error);
      setQuizStage(null);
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

  // 带字符限制的输入更新
  const handleInputChange = useCallback((value: string) => {
    setInputValue(value.slice(0, MAX_INPUT_LENGTH));
  }, []);

  // 自动调整 textarea 高度
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [inputValue]);

  // Enter 发送，Shift+Enter 换行
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        const form = e.currentTarget.closest("form");
        form?.requestSubmit();
      }
    },
    [],
  );

  // 复制状态管理
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 语音输入状态
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  // 记录语音识别开始前已有的文本，用于追加
  const preVoiceTextRef = useRef("");

  const isSpeechSupported = useSyncExternalStore(
    subscribeToBrowserCapability,
    getSpeechSupportSnapshot,
    getServerSpeechSupportSnapshot,
  );

  const toggleVoiceInput = useCallback(() => {
    if (isListening) {
      // 停止识别
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    if (!isSpeechSupported) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "zh-CN";

    // 保存当前已有文本
    preVoiceTextRef.current = inputValue;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      const combined = finalTranscript || interimTranscript;
      const prefix = preVoiceTextRef.current;
      const voiceText = prefix ? `${prefix} ${combined}` : combined;
      setInputValue(voiceText.slice(0, MAX_INPUT_LENGTH));

      // 如果有最终识别结果，更新 prefix 以支持持续追加
      if (finalTranscript) {
        preVoiceTextRef.current = prefix
          ? `${prefix} ${finalTranscript}`
          : finalTranscript;
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === "aborted") return; // abort() 触发，属于正常行为
      console.error("语音识别错误:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [isListening, isSpeechSupported, inputValue]);

  // 复制消息内容
  const handleCopy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("复制失败:", err);
    }
  }, []);

  // 压缩图片（确保不超过 1MB，最大边 1024px）
  const compressImage = useCallback(
    (file: File): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new window.Image();
          img.onload = () => {
            const canvas = document.createElement("canvas");
            const MAX_SIZE = 1024;
            let { width, height } = img;
            if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                height = (height / width) * MAX_SIZE;
                width = MAX_SIZE;
              } else {
                width = (width / height) * MAX_SIZE;
                height = MAX_SIZE;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d")!;
            ctx.drawImage(img, 0, 0, width, height);
            // 使用 JPEG 格式压缩，质量 0.8
            const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
            resolve(dataUrl);
          };
          img.onerror = () => reject(new Error("图片加载失败"));
          img.src = e.target?.result as string;
        };
        reader.onerror = () => reject(new Error("文件读取失败"));
        reader.readAsDataURL(file);
      }),
    [],
  );

  // 处理图片上传
  const handleImageUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      // 最多同时上传 4 张图片
      const filesToProcess = files.slice(0, 4 - pendingImages.length);

      try {
        const compressed = await Promise.all(
          filesToProcess.map((file) => compressImage(file)),
        );
        setPendingImages((prev) => [...prev, ...compressed].slice(0, 4));
      } catch (err) {
        console.error("图片处理失败:", err);
      }

      // 重置 input 以便再次选择同一文件
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [pendingImages.length, compressImage],
  );

  // 移除待发送的图片
  const removePendingImage = useCallback((index: number) => {
    setPendingImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // 处理粘贴剪切板中的图片
  const handlePaste = useCallback(
    async (e: React.ClipboardEvent) => {
      const items = Array.from(e.clipboardData.items);
      const imageFiles = items
        .filter((item) => item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null);

      if (imageFiles.length === 0) return;

      // 阻止默认粘贴行为（避免在输入框插入乱码）
      e.preventDefault();

      const filesToProcess = imageFiles.slice(0, 4 - pendingImages.length);
      if (filesToProcess.length === 0) return;

      try {
        const compressed = await Promise.all(
          filesToProcess.map((file) => compressImage(file)),
        );
        setPendingImages((prev) => [...prev, ...compressed].slice(0, 4));
      } catch (err) {
        console.error("粘贴图片处理失败:", err);
      }
    },
    [pendingImages.length, compressImage],
  );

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
        setMessages([]);
        setInputValue("");
        setPendingImages([]);
      }
      setPersonaId(persona.id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [messages, personaId, searchMode, setMessages],
  );

  // 处理快捷提示词点击
  const handleQuizSubmit = (messageId: string, answer: QuizAnswer) => {
    if (isLoading) return;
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
  };

  const handleQuickPrompt = (prompt: string) => {
    if (isLoading) return;
    setApiError(null);
    setActiveRequestSearchMode(searchMode);
    sendMessage(
      { text: prompt },
      {
        body: createChatRequestBody(personaId, searchMode, userName, replyLanguage),
      },
    );
  };

  const handleResponseAction = useCallback(
    (actionId: ResponseAction) => {
      if (isLoading) return;
      const context = getResponseActionContext(messages, lastAssistantId ?? "");
      const action = [...getResponseActions(context, isQuizGroupContext(messages, lastAssistantId ?? ""), personaId, isSubstantiveReply(messages.find((message) => message.id === lastAssistantId))), ...getMoreResponseActions(context, personaId)].find((item) => item.id === actionId);
      if (!action) return;
      const requestSearchMode = actionId === "verify" ? "always" : searchMode;
      setApiError(null);
      setActiveRequestSearchMode(requestSearchMode);
      sendMessage(
        { text: action.prompt },
        {
          body: createChatRequestBody(
            personaId,
            requestSearchMode,
            userName,
            replyLanguage,
          ),
        },
      );
    },
    [sendMessage, personaId, searchMode, userName, replyLanguage, messages, lastAssistantId, isLoading],
  );

  const scrollToBottom = useCallback(() => {
    const list = messageListRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, []);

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
    setMessages([]);
    setInputValue("");
    setPendingImages([]);
    setApiError(null);
    setActiveRequestSearchMode(null);
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setIsListening(false);
    preVoiceTextRef.current = "";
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
    setMessages([]);
    setInputValue("");
    setPendingImages([]);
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
      setPersonaId(restoredPersonaId);
      setSearchMode(restored.searchMode);
      setMessages(restored.messages);
      setInputValue("");
      setPendingImages([]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [messages, personaId, searchMode, setMessages],
  );

  // 重新生成最后一条 AI 回复
  const handleRegenerate = useCallback(() => {
    const lastAssistant = messages.findLast((message) => message.role === "assistant");
    if (!lastAssistant) return;

    // AI SDK 会复用原始用户消息，包含其中的图片 parts。
    setApiError(null);
    setActiveRequestSearchMode(searchMode);
    regenerate({
      messageId: lastAssistant.id,
      body: createChatRequestBody(personaId, searchMode, userName, replyLanguage),
    });
  }, [messages, personaId, searchMode, userName, replyLanguage, regenerate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, apiError, scrollToBottom]);

  const handleCycleSearchMode = useCallback(() => {
    const currentIndex = SEARCH_MODE_IDS.indexOf(searchMode);
    const nextMode = SEARCH_MODE_IDS[(currentIndex + 1) % SEARCH_MODE_IDS.length];
    setSearchMode(nextMode);
  }, [searchMode, setSearchMode]);

  const handleStop = useCallback(() => {
    setQuizStage(null);
    void stop();
  }, [stop]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    // 允许只发图片或只发文字
    if (!inputValue.trim() && pendingImages.length === 0) return;

    // 构建消息附件（图片）
    const files = pendingImages.map((dataUrl) => ({
      // AI SDK 6 期望的 FileUIPart 格式
      type: "file" as const,
      mediaType: "image/jpeg" as const,
      url: dataUrl,
    }));

    setApiError(null);
    setActiveRequestSearchMode(searchMode);
    sendMessage(
      {
        text: inputValue || "请看这张图片，帮我解决问题",
        files,
      },
      {
        body: createChatRequestBody(personaId, searchMode, userName, replyLanguage),
      },
    );

    // 发送前先关闭语音识别，abort() 不会再触发 onresult
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    preVoiceTextRef.current = "";

    setInputValue("");
    setPendingImages([]);
  };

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
    <form
      className="chat-composer flex w-full flex-col rounded-[22px] border border-[var(--input-border)]"
      onSubmit={handleSubmit}
    >
      {/* 图片预览区（收纳在输入框内部顶部） */}
      {pendingImages.length > 0 && (
        <div className="flex flex-wrap gap-2.5 px-3.5 pt-3.5">
          {pendingImages.map((src, index) => (
            <div key={src} className="group relative h-14 w-14">
              <Image
                src={src}
                alt={`待发送图片 ${index + 1}`}
                fill
                unoptimized
                className="rounded-xl object-cover"
                style={{ boxShadow: "var(--shadow-soft)" }}
              />
              <button
                type="button"
                onClick={() => removePendingImage(index)}
                aria-label={`移除第 ${index + 1} 张图片`}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 touch-manipulation items-center justify-center rounded-full transition-opacity duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-1"
                style={{
                  backgroundColor: "var(--hot-badge-bg)",
                  color: "var(--hot-badge-text)",
                }}
              >
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 通栏文本输入区 */}
      <div className="relative w-full min-w-0">
        <textarea
          ref={textareaRef}
          aria-label="消息内容"
          name="message"
          autoComplete="off"
          className={cn(
            "chat-input block max-h-32 min-h-12 w-full resize-none overflow-y-auto border-0 bg-transparent px-4 pb-2 text-base font-medium leading-6 placeholder:text-transparent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:placeholder:text-[var(--input-placeholder)]",
            pendingImages.length > 0 ? "pt-2.5" : "pt-3.5",
          )}
          style={{ color: "var(--input-text)" }}
          rows={1}
          value={inputValue}
          onChange={(e) => handleInputChange(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          maxLength={MAX_INPUT_LENGTH}
          placeholder={inputPlaceholder}
        />
        {inputValue.length === 0 ? (
          <span
            aria-hidden="true"
            className={cn(
              "chat-input pointer-events-none absolute left-4 right-4 truncate font-medium md:hidden",
              pendingImages.length > 0 ? "top-2.5" : "top-3.5",
            )}
            style={{ color: "var(--input-placeholder)" }}
          >
            {inputPlaceholder}
          </span>
        ) : null}
      </div>

      {/* 底部工具栏：左侧辅助与联网切换，右侧语音与主操作 */}
      <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-1">
        <div className="flex min-w-0 items-center gap-1.5">
          {/* 图片上传 */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="上传图片"
            disabled={isLoading || pendingImages.length >= 4}
            title={`上传图片（${pendingImages.length}/4）`}
            className="classic-btn-sm classic-btn-image relative inline-flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-[background-color,color,filter] duration-150 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-40 md:h-9 md:w-9"
            style={{
              backgroundColor: "var(--tool-bg)",
              color:
                pendingImages.length > 0
                  ? "var(--source-text)"
                  : "var(--tool-text)",
            }}
          >
            <ImagePlus aria-hidden="true" className="h-[18px] w-[18px]" />
            {pendingImages.length > 0 ? (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-text)",
                }}
              >
                {pendingImages.length}
              </span>
            ) : null}
          </button>

          {/* 联网模式快捷切换胶囊 */}
          <button
            type="button"
            onClick={handleCycleSearchMode}
            disabled={isLoading}
            aria-label={`联网模式：${currentSearchMode.label}，点击切换`}
            title={`${currentSearchMode.label}：${currentSearchMode.description}（点击切换）`}
            className="classic-btn-sm inline-flex h-10 shrink-0 touch-manipulation items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-[background-color,color,opacity,filter] duration-150 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-40 md:h-9"
            style={
              searchMode === "always"
                ? {
                    backgroundColor: "var(--source-bg)",
                    color: "var(--source-text)",
                  }
                : searchMode === "auto"
                  ? {
                      backgroundColor: "var(--tool-bg)",
                      color: "var(--tool-text)",
                    }
                  : {
                      backgroundColor: "transparent",
                      color: "var(--header-subtitle)",
                      opacity: 0.7,
                    }
            }
          >
            <CurrentSearchModeIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{currentSearchMode.label}</span>
            <span className="sm:hidden">{currentSearchMode.shortLabel}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* 字数接近上限时才显示，不挤压输入文本 */}
          {inputValue.length >= MAX_INPUT_LENGTH * 0.8 ? (
            <span
              className="px-1 text-xs font-semibold tabular-nums"
              style={{
                color:
                  inputValue.length >= MAX_INPUT_LENGTH
                    ? "var(--hot-badge-bg)"
                    : "var(--qp-3-icon)",
              }}
            >
              {inputValue.length}/{MAX_INPUT_LENGTH}
            </span>
          ) : null}

          {/* 语音输入 */}
          {isSpeechSupported && (
            <button
              type="button"
              data-listening={isListening || undefined}
              onClick={toggleVoiceInput}
              aria-label={isListening ? "停止语音输入" : "开始语音输入"}
              disabled={isLoading}
              title={isListening ? "停止语音输入" : "语音输入"}
              className={cn(
                "classic-btn-sm classic-btn-voice inline-flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-[background-color,color,filter] duration-150 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] disabled:cursor-not-allowed disabled:opacity-40 md:h-9 md:w-9",
                isListening && "animate-pulse motion-reduce:animate-none",
              )}
              style={
                isListening
                  ? {
                      backgroundColor: "var(--hot-badge-bg)",
                      color: "var(--hot-badge-text)",
                    }
                  : {
                      backgroundColor: "var(--tool-bg)",
                      color: "var(--tool-text)",
                    }
              }
            >
              {isListening ? (
                <MicOff aria-hidden="true" className="h-[18px] w-[18px]" />
              ) : (
                <Mic aria-hidden="true" className="h-[18px] w-[18px]" />
              )}
            </button>
          )}

          {/* 主操作：生成中显示停止，空闲时显示发送 */}
          {isLoading ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="停止生成"
              title="停止生成"
              className="classic-btn-sm inline-flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-[transform,filter] duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] md:h-9 md:w-9"
              style={{
                backgroundColor: "var(--hot-badge-bg)",
                color: "var(--hot-badge-text)",
              }}
            >
              <Square aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="发送消息"
              title="发送消息（Enter）"
              disabled={!hasDraft}
              className={cn(
                "classic-btn-sm classic-btn-send inline-flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-[background-color,color,transform,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)] md:h-9 md:w-9",
                hasDraft
                  ? "hover:bg-[var(--accent-hover)] active:scale-95"
                  : "cursor-not-allowed opacity-60",
              )}
              style={
                hasDraft
                  ? {
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-text)",
                    }
                  : {
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--input-placeholder)",
                    }
              }
            >
              <Send aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </form>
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
          {/* 隐藏的文件输入（启动页与对话页共用） */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageUpload}
          />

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
                  <p
                    className="mt-2 max-w-[44ch] text-sm font-medium leading-relaxed sm:text-base"
                    style={{ color: "var(--header-subtitle)" }}
                  >
                    {opening.intro}
                  </p>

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
                className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4 sm:px-5 md:py-6"
                style={{ backgroundColor: "var(--surface-canvas)" }}
              >
                {messages.map((message) => {
                  // Keep the continuation instruction in model context and saved history,
                  // while the conversation goes straight from the button to the next quiz.
                  if (message.role === "user" && message.parts.length === 1 &&
                    message.parts[0].type === "text" && isNextQuizPrompt(message.parts[0].text)) return null;
                  const pendingQuiz = isLoading && message.id === lastAssistantId ? quizStage : null;
                  const layout = pendingQuiz ? "mixed" : getMessageLayout(message, isLoading && message.id === lastAssistantId);
                  const cardOnly = layout === "cards" || layout === "compact-cards";
                  const hasEmbeddedCard = message.role === "assistant" && (
                    layout !== "text" ||
                    message.parts.some((part) => part.type === "text" && /^[ \t]*(`{3,}|~{3,})(chart|quiz|sentence|choice)[ \t]*\r?\n/m.test(part.text))
                  );
                  return (
                    <div
                      key={message.id}
                      className={cn(
                        "mx-auto flex w-full max-w-[820px]",
                        message.role === "user" ? "justify-end" : "justify-start",
                      )}
                    >
                      <div
                        className={cn(
                          "flex min-w-0 items-start",
                          message.role === "user"
                            ? "max-w-[92%] flex-row-reverse gap-2.5 md:max-w-[78%]"
                            : cn("w-full flex-col gap-1.5 md:flex-row md:gap-2.5", layout === "mixed" || layout === "cards" ? "max-w-[820px]" : "max-w-[740px]"),
                        )}
                      >
                        <div
                          role="img"
                          aria-label={message.role === "user" ? "用户头像" : "聊聊机头像"}
                          className={cn(
                            "classic-avatar flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-0 bg-cover bg-center md:h-8 md:w-8",
                            message.role === "assistant" && "md:sticky md:top-2",
                          )}
                          style={{
                            backgroundColor:
                              message.role === "user"
                                ? "var(--user-avatar-bg)"
                                : "var(--ai-avatar-bg)",
                            backgroundImage:
                              message.role === "user" && userAvatar
                                ? `url(${userAvatar})`
                                : undefined,
                          }}
                        >
                          {message.role === "user" ? (
                            userAvatar ? null : (
                              <UserIcon
                                aria-hidden="true"
                                className="h-4 w-4"
                                style={{ color: "var(--accent)" }}
                              />
                            )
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
                        <ReplyFollowUpProvider disabled={isLoading} allowEntry={layout !== "text" || getMessageText(message.parts).length >= 180}>
                          <div
                            className={cn(
                              "group relative min-w-0",
                              message.role === "assistant" && "w-full",
                            )}
                          >
                            <div
                              className={cn(
                                "chat-message break-words text-base font-normal leading-relaxed",
                                cardOnly
                                  ? "chat-message-cards border-0 p-0"
                                  : message.role === "user"
                                    ? "classic-bubble rounded-[20px] rounded-tr-[6px] border-0 px-4 py-2.5"
                                    : "classic-bubble rounded-[20px] rounded-tl-[6px] border-0 px-4 py-3.5",
                                layout === "mixed" && "chat-message-wide",
                                message.role === "assistant" && (
                                  hasEmbeddedCard
                                    ? "w-full"
                                    : "w-full md:w-fit md:max-w-full"
                                ),
                              )}
                              style={{
                                backgroundColor:
                                  message.role === "user"
                                    ? "var(--user-bubble-bg)"
                                    : cardOnly ? "transparent" : "var(--ai-bubble-bg)",
                                color:
                                  message.role === "user"
                                    ? "var(--user-bubble-text)"
                                    : "var(--ai-bubble-text)",
                              }}
                            >
                              {/* AI SDK v6 官方推荐: 使用 switch/case 遍历 message.parts */}
                              {message.parts.map((part, partIndex) => {
                                const key = `${message.id}-${partIndex}`;
                                switch (part.type) {
                                  case "text":
                                    return message.role === "user" ? (
                                      <span key={key}>{part.text}</span>
                                    ) : (
                                      <MarkdownContent
                                        key={key}
                                        text={part.text}
                                        isStreaming={isLoading && message.id === lastAssistantId}
                                        quizPrefix={String(partIndex)}
                                        storyControls={{ disabled: isLoading || messages.at(-1)?.id !== message.id, reply: getStoryChoiceReply(messages, message.id), onChoose: handleQuickPrompt }}
                                        onFollowUp={isLoading ? undefined : handleQuickPrompt}
                                        quizControls={{
                                          answers: readQuizAnswers(message.metadata),
                                          disabled: isLoading,
                                          onSubmit: (answer) => handleQuizSubmit(message.id, answer),
                                          onFollowUp: isLoading ? undefined : handleQuickPrompt,
                                        }}
                                      />
                                    );
                                  case "file":
                                    // 渲染用户上传的图片
                                    if (part.mediaType?.startsWith("image/")) {
                                      return (
                                        <Image
                                          key={key}
                                          src={part.url}
                                          alt="上传的图片"
                                          width={1024}
                                          height={1024}
                                          unoptimized
                                          className="mt-2 h-auto w-auto max-w-full rounded-2xl border-0"
                                          style={{ boxShadow: "var(--shadow-soft)" }}
                                        />
                                      );
                                    }
                                    return null;
                                  default:
                                    return null;
                                }
                              })}

                              {pendingQuiz ? <QuizSkeleton stage={pendingQuiz} /> : null}
                              {message.role === "assistant" ? (
                                <SourceList
                                  parts={message.parts}
                                  metadata={message.metadata}
                                  isComplete={!isLoading || message.id !== lastAssistantId}
                                />
                              ) : null}
                            </div>
                            {message.role === "assistant" ? (
                              <ResponseActions
                                disabled={isLoading}
                                showLearningActions={message.id === lastAssistantId}
                                isCopied={copiedId === message.id}
                                isRegenerating={
                                  isLoading && message.id === lastAssistantId
                                }
                                onAction={handleResponseAction}
                                context={getResponseActionContext(messages, message.id)}
                                grouped={isQuizGroupContext(messages, message.id)}
                                personaId={personaId}
                                substantive={isSubstantiveReply(message)}
                                onRegenerate={handleRegenerate}
                                onCopy={() =>
                                  handleCopy(getMessageText(message.parts), message.id)
                                }
                              />
                            ) : message.role === "user" && getMessageText(message.parts).trim() ? (
                              <div className="mt-1.5 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleCopy(getMessageText(message.parts), message.id)}
                                  className="user-message-copy inline-flex h-7 w-7 items-center justify-center rounded-lg border-0 p-0 text-xs font-medium transition-[opacity,background-color,color,filter] duration-150 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)]"
                                  style={{
                                    backgroundColor: "var(--surface-subtle)",
                                    color: "var(--header-subtitle)",
                                  }}
                                  aria-label={copiedId === message.id ? "消息已复制" : "复制消息"}
                                  title={copiedId === message.id ? "已复制" : "复制"}
                                >
                                  {copiedId === message.id ? (
                                    <Check aria-hidden="true" className="h-3.5 w-3.5" style={{ color: "var(--quiz-correct-text)" }} />
                                  ) : (
                                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </ReplyFollowUpProvider>
                      </div>
                    </div>
                  );
                })}
                {isLoading &&
                  (() => {
                    if (quizStage) return null;
                    const lastMsg = messages[messages.length - 1];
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
                      onMount={scrollToBottom}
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
