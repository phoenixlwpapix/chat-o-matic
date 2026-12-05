"use client";

import { memo, useCallback, useMemo } from "react";
import Image from "next/image";
import type { UIMessage } from "ai";
import { Check, Copy, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownContent } from "@/components/markdown-content";
import { QuizSkeleton } from "@/components/quiz-skeleton";
import { ReplyFollowUpProvider } from "@/components/reply-follow-up";
import {
  ResponseActions,
  type ResponseAction,
} from "@/components/response-actions";
import { SourceList } from "@/components/source-list";
import { splitUserMessageBlocks } from "@/lib/chat-text";
import { getMessageLayout } from "@/lib/message-layout";
import { readQuizAnswers, type QuizAnswer } from "@/lib/quizzes";
import {
  isSubstantiveReply,
  type ResponseActionContext,
} from "@/lib/response-actions";

const EMBEDDED_CARD_FENCE_RE =
  /^[ \t]*(`{3,}|~{3,})(chart|quiz|sentence|choice)[ \t]*\r?\n/m;

export function getMessageText(parts: UIMessage["parts"]): string {
  return parts
    .filter(
      (part): part is { type: "text"; text: string } => part.type === "text",
    )
    .map((part) => part.text)
    .join("");
}

function UserMessageText({ text }: { text: string }) {
  const blocks = useMemo(() => splitUserMessageBlocks(text), [text]);
  if (blocks.length === 0) return null;
  if (blocks.length === 1 && blocks[0].type === "paragraph") {
    return <p className="m-0 whitespace-pre-wrap">{blocks[0].content}</p>;
  }
  return (
    <div className="space-y-1.5">
      {blocks.map((block, index) =>
        block.type === "code" ? (
          <pre
            key={index}
            className="m-0 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-current/[0.06] px-3 py-2 font-mono text-[0.9em] leading-relaxed"
          >
            {block.content}
          </pre>
        ) : (
          <p key={index} className="m-0 whitespace-pre-wrap">
            {block.content}
          </p>
        ),
      )}
    </div>
  );
}

export interface ChatMessageItemProps {
  message: UIMessage;
  isLoading: boolean;
  isLastAssistant: boolean;
  isLastMessage: boolean;
  isRegenerating: boolean;
  pendingQuiz: "generating" | "validating" | null;
  storyChoiceReply?: string;
  responseActionContext: ResponseActionContext;
  isQuizGroup: boolean;
  personaId: string;
  userAvatar: string | null;
  isCopied: boolean;
  onQuickPrompt: (prompt: string) => void;
  onQuizSubmit: (messageId: string, answer: QuizAnswer) => void;
  onResponseAction: (action: ResponseAction) => void;
  onRegenerate: () => void;
  onCopy: (text: string, id: string) => void;
  onMediaLoad?: () => void;
}

export const ChatMessageItem = memo(function ChatMessageItem({
  message,
  isLoading,
  isLastAssistant,
  isLastMessage,
  isRegenerating,
  pendingQuiz,
  storyChoiceReply,
  responseActionContext,
  isQuizGroup,
  personaId,
  userAvatar,
  isCopied,
  onQuickPrompt,
  onQuizSubmit,
  onResponseAction,
  onRegenerate,
  onCopy,
  onMediaLoad,
}: ChatMessageItemProps) {
  const isStreaming = isLoading && isLastAssistant && isLastMessage;
  const layout = useMemo(
    () => (pendingQuiz ? "mixed" : getMessageLayout(message, isStreaming)),
    [message, isStreaming, pendingQuiz],
  );
  const cardOnly = layout === "cards" || layout === "compact-cards";
  const hasEmbeddedCard = useMemo(
    () =>
      message.role === "assistant" &&
      (layout !== "text" ||
        message.parts.some(
          (part) =>
            part.type === "text" && EMBEDDED_CARD_FENCE_RE.test(part.text),
        )),
    [message.role, message.parts, layout],
  );
  const messageText = useMemo(
    () => getMessageText(message.parts),
    [message.parts],
  );
  const quizAnswers = useMemo(
    () => readQuizAnswers(message.metadata),
    [message.metadata],
  );
  const substantive = useMemo(() => isSubstantiveReply(message), [message]);
  const handleQuizSubmit = useCallback(
    (answer: QuizAnswer) => onQuizSubmit(message.id, answer),
    [onQuizSubmit, message.id],
  );
  const handleCopyMessage = useCallback(
    () => onCopy(messageText, message.id),
    [onCopy, messageText, message.id],
  );
  const storyControls = useMemo(
    () => ({
      disabled: isLoading || !isLastMessage,
      reply: storyChoiceReply,
      onChoose: onQuickPrompt,
    }),
    [isLoading, isLastMessage, storyChoiceReply, onQuickPrompt],
  );
  const quizControls = useMemo(
    () => ({
      answers: quizAnswers,
      disabled: isLoading,
      onSubmit: handleQuizSubmit,
      onFollowUp: onQuickPrompt,
    }),
    [quizAnswers, isLoading, handleQuizSubmit, onQuickPrompt],
  );

  return (
    <div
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
            : cn(
                "w-full flex-col gap-1.5 md:flex-row md:gap-2.5",
                layout === "mixed" || layout === "cards"
                  ? "max-w-[820px]"
                  : "max-w-[740px]",
              ),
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
        <ReplyFollowUpProvider
          disabled={isLoading}
          allowEntry={layout !== "text" || messageText.length >= 180}
        >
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
                message.role === "assistant" &&
                  (hasEmbeddedCard
                    ? "w-full"
                    : "w-full md:w-fit md:max-w-full"),
              )}
              style={{
                backgroundColor:
                  message.role === "user"
                    ? "var(--user-bubble-bg)"
                    : cardOnly
                      ? "transparent"
                      : "var(--ai-bubble-bg)",
                color:
                  message.role === "user"
                    ? "var(--user-bubble-text)"
                    : "var(--ai-bubble-text)",
              }}
            >
              {message.parts.map((part, partIndex) => {
                const key = `${message.id}-${partIndex}`;
                switch (part.type) {
                  case "text":
                    return message.role === "user" ? (
                      <UserMessageText key={key} text={part.text} />
                    ) : (
                      <MarkdownContent
                        key={key}
                        text={part.text}
                        isStreaming={isStreaming}
                        quizPrefix={String(partIndex)}
                        storyControls={storyControls}
                        onFollowUp={onQuickPrompt}
                        quizControls={quizControls}
                      />
                    );
                  case "file":
                    if (part.mediaType?.startsWith("image/")) {
                      return (
                        <Image
                          key={key}
                          src={part.url}
                          alt="上传的图片"
                          width={1024}
                          height={1024}
                          unoptimized
                          onLoad={onMediaLoad}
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
                  isComplete={!isStreaming}
                />
              ) : null}
            </div>
            {message.role === "assistant" ? (
              <ResponseActions
                disabled={isLoading}
                showLearningActions={isLastAssistant && isLastMessage}
                isCopied={isCopied}
                isRegenerating={isRegenerating}
                onAction={onResponseAction}
                context={responseActionContext}
                grouped={isQuizGroup}
                personaId={personaId}
                substantive={substantive}
                onRegenerate={onRegenerate}
                onCopy={handleCopyMessage}
              />
            ) : message.role === "user" && messageText.trim() ? (
              <div className="mt-1.5 flex justify-end">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="user-message-copy inline-flex h-7 w-7 items-center justify-center rounded-lg border-0 p-0 text-xs font-medium transition-[opacity,background-color,color,filter] duration-150 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--input-focus-ring)]"
                  style={{
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--header-subtitle)",
                  }}
                  aria-label={isCopied ? "消息已复制" : "复制消息"}
                  title={isCopied ? "已复制" : "复制"}
                >
                  {isCopied ? (
                    <Check
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                      style={{ color: "var(--quiz-correct-text)" }}
                    />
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
});
