"use client";

import { createContext, isValidElement, useContext, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkCjkFriendlyStrikethrough from "remark-cjk-friendly-gfm-strikethrough/parseOnly";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { normalizeMarkdown } from "@/lib/markdown";
import { getLegacyQuizOffset } from "@/lib/legacy-quiz-markdown";
import { ChatChart } from "@/components/chat-chart";
import { ChatQuiz, type QuizControls } from "@/components/chat-quiz";
import { ChatStoryChoices, type StoryChoiceControls } from "@/components/chat-story-choices";
import { ChatSentence } from "@/components/chat-sentence";
import { ParagraphFollowUp } from "@/components/paragraph-follow-up";

export { normalizeMarkdown } from "@/lib/markdown";

const LazySyntaxHighlight = dynamic(
  () =>
    import("@/components/syntax-highlight").then(
      (module) => module.SyntaxHighlight,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-24 overflow-hidden rounded-2xl border border-[var(--divider)] bg-[#1d2421]" />
    ),
  },
);

function MarkdownCode({ className, children, ...props }: React.ComponentProps<"code">) {
  const match = /language-(\w+)/.exec(className ?? "");
  const language = match?.[1] ?? "";
  const code = String(children).replace(/\n$/, "");

  if (!className) {
    return (
      <code
        className="rounded-md bg-[var(--inline-code-bg)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--inline-code-text)] before:content-none after:content-none"
        {...props}
      >
        {children}
      </code>
    );
  }

  return <LazySyntaxHighlight code={code} language={language} />;
}

const MarkdownStreamContext = createContext({ text: "", sourceText: "", isStreaming: false });
const QuizContext = createContext<QuizControls & { prefix: string }>({ answers: [], disabled: true, prefix: "" });
const StoryChoiceContext = createContext<StoryChoiceControls>({ disabled: true });
const FollowUpContext = createContext<((prompt: string) => void) | undefined>(undefined);

const MarkdownParagraph: NonNullable<Components["p"]> = ({ children, node }) => {
  const { text } = useContext(MarkdownStreamContext);
  const onFollowUp = useContext(FollowUpContext);
  const start = node?.position?.start.offset;
  const end = node?.position?.end.offset;
  const quote = start !== undefined && end !== undefined ? text.slice(start, end) : "";
  return <ParagraphFollowUp quote={quote} onFollowUp={onFollowUp}>{children}</ParagraphFollowUp>;
};

const MarkdownPre: NonNullable<Components["pre"]> = ({ children, node, ...props }) => {
  const { text, sourceText, isStreaming } = useContext(MarkdownStreamContext);
  const controls = useContext(QuizContext);
  const storyControls = useContext(StoryChoiceContext);
  const onFollowUp = useContext(FollowUpContext);
  if (isValidElement<ComponentProps<"code">>(children) && ["language-chart", "language-quiz", "language-sentence", "language-choice"].includes(children.props.className ?? "")) {
    const language = children.props.className?.slice("language-".length);
    const raw = String(children.props.children).replace(/\n$/, "");
    const block = text.slice(node?.position?.start.offset, node?.position?.end.offset);
    const lines = block.trimEnd().split("\n");
    const opening = /^\s*(`{3,}|~{3,})(?:chart|quiz|sentence|choice)\s*$/.exec(lines[0] ?? "");
    const closing = /^\s*(`{3,}|~{3,})\s*$/.exec(lines.at(-1) ?? "");
    const closed = Boolean(opening && closing && lines.length > 1 && opening[1][0] === closing[1][0] && closing[1].length >= opening[1].length);
    if (language === "quiz") {
      const quizKey = `${controls.prefix}:${node?.position?.start.offset ?? 0}`;
      const position = node?.position?.start;
      const legacyQuizKey = controls.answers.length && position
        ? `${controls.prefix}:${getLegacyQuizOffset(sourceText, position.line, position.column)}`
        : undefined;
      return <ChatQuiz key={`${quizKey}:${raw}`} {...controls} quizKey={quizKey} legacyQuizKey={legacyQuizKey} raw={raw} pending={isStreaming && !closed} />;
    }
    if (language === "choice") return <ChatStoryChoices raw={raw} pending={isStreaming && !closed} {...storyControls} disabled={isStreaming || storyControls.disabled} />;
    if (language === "sentence") return <ChatSentence raw={raw} pending={isStreaming && !closed} onFollowUp={onFollowUp} />;
    return <ChatChart raw={raw} pending={isStreaming && !closed} />;
  }
  if (isValidElement<ComponentProps<"code">>(children) && children.props.className) {
    return <div className="not-prose my-4">{children}</div>;
  }
  return (
    <pre
      className="my-4 overflow-x-auto rounded-2xl border border-[var(--divider)] bg-[var(--surface-subtle)] px-4 py-3.5 text-sm leading-relaxed text-[var(--ai-bubble-text)] [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit"
      {...props}
    >
      {children}
    </pre>
  );
};

const MarkdownBlockquote: NonNullable<Components["blockquote"]> = ({ children, ...props }) => (
  <blockquote
    className="my-4 rounded-xl border-l-[3px] border-l-[var(--accent)] bg-[var(--surface-subtle)] py-2.5 pl-4 pr-3.5 not-italic text-[var(--ai-bubble-text)] [&_p]:before:content-none [&_p]:after:content-none [&_p:first-child]:mt-0 [&_p:last-child]:mb-0"
    {...props}
  >
    {children}
  </blockquote>
);

const MarkdownTable: NonNullable<Components["table"]> = ({ children, ...props }) => (
  <div className="my-4 overflow-x-auto rounded-2xl border border-[var(--divider)] bg-[var(--surface-elevated)]">
    <table className="!my-0 w-full border-collapse text-left text-sm" {...props}>
      {children}
    </table>
  </div>
);

const MarkdownThead: NonNullable<Components["thead"]> = ({ children, ...props }) => (
  <thead className="bg-[var(--surface-subtle)]" {...props}>
    {children}
  </thead>
);

const MarkdownTh: NonNullable<Components["th"]> = ({ children, ...props }) => (
  <th
    className="border-b border-[var(--divider)] px-3.5 py-2.5 text-xs font-semibold tracking-wide text-[var(--header-text)]"
    {...props}
  >
    {children}
  </th>
);

const MarkdownTd: NonNullable<Components["td"]> = ({ children, ...props }) => (
  <td
    className="border-b border-[var(--divider)] px-3.5 py-2.5 align-top text-[var(--ai-bubble-text)] [tr:last-child_&]:border-b-0"
    {...props}
  >
    {children}
  </td>
);

const MarkdownLink: NonNullable<Components["a"]> = ({ children, ...props }) => (
  <a
    className="font-medium text-[var(--source-text)] underline decoration-current/35 underline-offset-4 transition-opacity duration-150 hover:opacity-80"
    {...props}
  >
    {children}
  </a>
);

const MARKDOWN_COMPONENTS: Components = {
  code: MarkdownCode,
  pre: MarkdownPre,
  p: MarkdownParagraph,
  blockquote: MarkdownBlockquote,
  table: MarkdownTable,
  thead: MarkdownThead,
  th: MarkdownTh,
  td: MarkdownTd,
  a: MarkdownLink,
};

export function MarkdownContent({ text, isStreaming = false, quizControls, quizPrefix = "", onFollowUp, storyControls }: { text: string; isStreaming?: boolean; quizControls?: QuizControls; storyControls?: StoryChoiceControls; quizPrefix?: string; onFollowUp?: (prompt: string) => void }) {
  const normalized = normalizeMarkdown(text);
  return (
    <MarkdownStreamContext.Provider value={{ text: normalized, sourceText: text, isStreaming }}>
    <QuizContext.Provider value={{ answers: [], disabled: true, ...quizControls, prefix: quizPrefix }}>
    <StoryChoiceContext.Provider value={storyControls ?? { disabled: true }}>
    <FollowUpContext.Provider value={isStreaming ? undefined : onFollowUp}>
    <div className="markdown-content prose prose-base max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkCjkFriendly, remarkCjkFriendlyStrikethrough, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={MARKDOWN_COMPONENTS}
      >
        {normalized}
      </ReactMarkdown>
    </div>
    </FollowUpContext.Provider>
    </StoryChoiceContext.Provider>
    </QuizContext.Provider>
    </MarkdownStreamContext.Provider>
  );
}
