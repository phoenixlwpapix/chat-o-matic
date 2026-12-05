"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import {
  Globe2,
  ImagePlus,
  Mic,
  MicOff,
  Radio,
  Send,
  Square,
  WifiOff,
  X,
} from "lucide-react";
import { applyPastedText, isCodeClipboard } from "@/lib/chat-text";
import { MAX_INPUT_LENGTH } from "@/lib/constants";
import { getSearchMode, type SearchMode } from "@/lib/search-modes";
import { cn } from "@/lib/utils";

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

const subscribeToBrowserCapability = () => () => undefined;
const getSpeechSupportSnapshot = () =>
  "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
const getServerSpeechSupportSnapshot = () => false;

const SEARCH_MODE_ICONS = {
  auto: Radio,
  always: Globe2,
  off: WifiOff,
} as const;

export interface ChatComposerImageFile {
  type: "file";
  mediaType: "image/jpeg";
  url: string;
}

export interface ChatComposerProps {
  isLoading: boolean;
  searchMode: SearchMode;
  defaultPlaceholder: string;
  onCycleSearchMode: () => void;
  onStop: () => void;
  onSend: (payload: { text: string; files: ChatComposerImageFile[] }) => void;
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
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
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error("图片加载失败"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsDataURL(file);
  });
}

export const ChatComposer = memo(function ChatComposer({
  isLoading,
  searchMode,
  defaultPlaceholder,
  onCycleSearchMode,
  onStop,
  onSend,
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingSelectionRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const preVoiceTextRef = useRef("");
  const [inputValue, setInputValue] = useState("");
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);

  const isSpeechSupported = useSyncExternalStore(
    subscribeToBrowserCapability,
    getSpeechSupportSnapshot,
    getServerSpeechSupportSnapshot,
  );

  const currentSearchMode = getSearchMode(searchMode);
  const CurrentSearchModeIcon = SEARCH_MODE_ICONS[searchMode];
  const hasDraft = Boolean(inputValue.trim() || pendingImages.length > 0);
  const inputPlaceholder =
    pendingImages.length > 0
      ? "添加说明，或直接发送图片…"
      : defaultPlaceholder;

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 208)}px`;
    if (pendingSelectionRef.current !== null) {
      const pos = Math.min(pendingSelectionRef.current, el.value.length);
      el.setSelectionRange(pos, pos);
      pendingSelectionRef.current = null;
    }
  }, [inputValue]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
  }, []);

  const handleInputChange = useCallback((value: string) => {
    setInputValue(value.slice(0, MAX_INPUT_LENGTH));
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        !e.nativeEvent.isComposing &&
        e.keyCode !== 229
      ) {
        e.preventDefault();
        const form = e.currentTarget.closest("form");
        form?.requestSubmit();
      }
    },
    [],
  );

  const toggleVoiceInput = useCallback(() => {
    if (isListening) {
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

      if (finalTranscript) {
        preVoiceTextRef.current = prefix
          ? `${prefix} ${finalTranscript}`
          : finalTranscript;
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === "aborted") return;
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

  const handleImageUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      const filesToProcess = files.slice(0, 4 - pendingImages.length);

      try {
        const compressed = await Promise.all(
          filesToProcess.map((file) => compressImage(file)),
        );
        setPendingImages((prev) => [...prev, ...compressed].slice(0, 4));
      } catch (err) {
        console.error("图片处理失败:", err);
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [pendingImages.length],
  );

  const removePendingImage = useCallback((index: number) => {
    setPendingImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handlePaste = useCallback(
    async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const items = Array.from(e.clipboardData.items);
      const imageFiles = items
        .filter((item) => item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null);

      if (imageFiles.length > 0) {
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
        return;
      }

      const pastedText = e.clipboardData.getData("text/plain");
      if (!pastedText) return;

      const preserveBlankLines = isCodeClipboard({
        types: e.clipboardData.types,
        html: e.clipboardData.getData("text/html"),
      });
      const el = e.currentTarget;
      const result = applyPastedText({
        currentValue: inputValue,
        selectionStart: el.selectionStart ?? inputValue.length,
        selectionEnd: el.selectionEnd ?? inputValue.length,
        pastedText,
        maxLength: MAX_INPUT_LENGTH,
        preserveBlankLines,
      });

      if (!result.changedFromNative) return;

      e.preventDefault();
      if (result.value === inputValue) {
        el.setSelectionRange(result.cursor, result.cursor);
        return;
      }
      pendingSelectionRef.current = result.cursor;
      setInputValue(result.value);
    },
    [inputValue, pendingImages.length],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    const trimmedText = inputValue.trim();
    if (!trimmedText && pendingImages.length === 0) return;

    const files: ChatComposerImageFile[] = pendingImages.map((dataUrl) => ({
      type: "file" as const,
      mediaType: "image/jpeg" as const,
      url: dataUrl,
    }));

    onSend({
      text: trimmedText || "请看这张图片，帮我解决问题",
      files,
    });

    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    preVoiceTextRef.current = "";
    setInputValue("");
    setPendingImages([]);
  };

  return (
    <form
      className="chat-composer flex w-full flex-col rounded-[22px] border border-[var(--input-border)]"
      onSubmit={handleSubmit}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleImageUpload}
      />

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

      <div className="relative w-full min-w-0">
        <textarea
          ref={textareaRef}
          aria-label="消息内容"
          name="message"
          autoComplete="off"
          className={cn(
            "chat-input block max-h-52 min-h-12 w-full resize-none overflow-y-auto border-0 bg-transparent px-4 pb-2 text-base font-medium leading-6 placeholder:text-transparent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:placeholder:text-[var(--input-placeholder)]",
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

      <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-1">
        <div className="flex min-w-0 items-center gap-1.5">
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

          <button
            type="button"
            onClick={onCycleSearchMode}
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
            <CurrentSearchModeIcon
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0"
            />
            <span className="hidden sm:inline">{currentSearchMode.label}</span>
            <span className="sm:hidden">{currentSearchMode.shortLabel}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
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

          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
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
});
