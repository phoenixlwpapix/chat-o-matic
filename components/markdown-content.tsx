"use client";

import {
  createContext,
  isValidElement,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
} from "react";
import { Check, Copy } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkCjkFriendlyStrikethrough from "remark-cjk-friendly-gfm-strikethrough/parseOnly";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { normalizeMarkdown, remarkHtmlBreaks } from "@/lib/markdown";
import { getLegacyQuizOffset } from "@/lib/legacy-quiz-markdown";
import { ChatChart } from "@/components/chat-chart";
import { ChatQuiz, type QuizControls } from "@/components/chat-quiz";
import { ChatStoryChoices, type StoryChoiceControls } from "@/components/chat-story-choices";
import { ChatSentence } from "@/components/chat-sentence";
import { ParagraphFollowUp } from "@/components/paragraph-follow-up";
import type { SyntaxHighlightBodyProps } from "@/components/syntax-highlight";
import type { QuizAnswer } from "@/lib/quizzes";

export { normalizeMarkdown } from "@/lib/markdown";

const REMARK_PLUGINS = [
  remarkGfm,
  remarkCjkFriendly,
  remarkCjkFriendlyStrikethrough,
  remarkMath,
  remarkHtmlBreaks,
];
const REHYPE_PLUGINS = [rehypeKatex];
const EMPTY_QUIZ_ANSWERS: QuizAnswer[] = [];
const SPECIAL_CARD_CLASSES = new Set([
  "language-chart",
  "language-quiz",
  "language-sentence",
  "language-choice",
]);

const CODE_PRE_STYLE: CSSProperties = {
  margin: 0,
  borderRadius: 0,
  padding: "1rem 1.125rem",
  background: "transparent",
  color: "#abb2bf",
  textShadow: "none",
  fontFamily:
    "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: "0.875rem",
  lineHeight: 1.65,
  overflowX: "auto",
  overflowY: "hidden",
  tabSize: 2,
  whiteSpace: "pre",
  wordSpacing: "normal",
  wordBreak: "normal",
};

const CODE_TAG_STYLE: CSSProperties = {
  display: "block",
  background: "transparent",
  color: "#abb2bf",
  textShadow: "none",
  fontFamily:
    "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: "0.875rem",
  lineHeight: 1.65,
  whiteSpace: "pre",
  wordSpacing: "normal",
  wordBreak: "normal",
  tabSize: 2,
};

type HighlighterComponent = ComponentType<SyntaxHighlightBodyProps>;
let cachedHighlighter: HighlighterComponent | null = null;
let highlighterPromise: Promise<HighlighterComponent> | null = null;

function loadSyntaxHighlighter(): Promise<HighlighterComponent> {
  if (cachedHighlighter) return Promise.resolve(cachedHighlighter);
  if (!highlighterPromise) {
    highlighterPromise = import("@/components/syntax-highlight").then((module) => {
      cachedHighlighter = module.SyntaxHighlightBody;
      return module.SyntaxHighlightBody;
    });
  }
  return highlighterPromise;
}

const CopyCodeButton = memo(function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    } catch (error) {
      console.error("复制代码失败:", error);
    }
  }, [code]);

  return (
    <button
      type="button"
      onClick={copyCode}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-[#b8cac2] transition-[background-color,color] duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
      aria-label={copied ? "代码已复制" : "复制代码"}
      title={copied ? "代码已复制" : "复制代码"}
    >
      {copied ? (
        <>
          <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#7fd4b0]" />
          <span>已复制</span>
        </>
      ) : (
        <>
          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
          <span>复制</span>
        </>
      )}
    </button>
  );
});

const CodeBlock = memo(function CodeBlock({
  code,
  language,
  streaming,
}: {
  code: string;
  language: string;
  streaming: boolean;
}) {
  const [Highlighter, setHighlighter] = useState<HighlighterComponent | null>(
    () => cachedHighlighter,
  );

  useEffect(() => {
    if (Highlighter) return;
    let active = true;
    void loadSyntaxHighlighter().then((component) => {
      if (active) setHighlighter(() => component);
    });
    return () => {
      active = false;
    };
  }, [Highlighter]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--divider)] bg-[#1d2421] [contain:layout_style]">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.04] px-4 py-2">
        <span className="font-mono text-xs font-medium tracking-wide text-[#9db1a8]">
          {language || "code"}
        </span>
        <CopyCodeButton code={code} />
      </div>
      {streaming || !Highlighter ? (
        <div style={CODE_PRE_STYLE}>
          <code style={CODE_TAG_STYLE}>{code}</code>
        </div>
      ) : (
        <Highlighter
          code={code}
          language={language}
          preStyle={CODE_PRE_STYLE}
          codeStyle={CODE_TAG_STYLE}
        />
      )}
    </div>
  );
});

function extractCodeLanguage(className?: string): string {
  const match = /language-([^\s]+)/.exec(className ?? "");
  return match?.[1] ?? "";
}

function isCodeFenceClosed(
  text: string,
  startOffset?: number,
  endOffset?: number,
): boolean {
  if (startOffset === undefined || endOffset === undefined) return true;
  const block = text.slice(startOffset, endOffset);
  const lines = block.trimEnd().split(/\r?\n/);
  const opening = /^\s*(`{3,}|~{3,})/.exec(lines[0] ?? "");
  const closing = /^\s*(`{3,}|~{3,})\s*$/.exec(lines.at(-1) ?? "");
  return Boolean(
    opening &&
      closing &&
      lines.length > 1 &&
      opening[1][0] === closing[1][0] &&
      closing[1].length >= opening[1].length,
  );
}

function MarkdownCode({ className, children, ...props }: React.ComponentProps<"code">) {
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

  const language = extractCodeLanguage(className);
  const code = String(children).replace(/\n$/, "");
  return <CodeBlock code={code} language={language} streaming={false} />;
}

const MarkdownStreamContext = createContext({ text: "", sourceText: "", isStreaming: false });
const QuizContext = createContext<QuizControls & { prefix: string }>({ answers: EMPTY_QUIZ_ANSWERS, disabled: true, prefix: "" });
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

function MarkdownSpecialPre({
  className,
  raw,
  startOffset,
  endOffset,
  startLine,
  startColumn,
}: {
  className: string;
  raw: string;
  startOffset?: number;
  endOffset?: number;
  startLine?: number;
  startColumn?: number;
}) {
  const { text, sourceText, isStreaming } = useContext(MarkdownStreamContext);
  const controls = useContext(QuizContext);
  const storyControls = useContext(StoryChoiceContext);
  const onFollowUp = useContext(FollowUpContext);
  const language = className.slice("language-".length);
  const block = text.slice(startOffset, endOffset);
  const lines = block.trimEnd().split("\n");
  const opening = /^\s*(`{3,}|~{3,})(?:chart|quiz|sentence|choice)\s*$/.exec(lines[0] ?? "");
  const closing = /^\s*(`{3,}|~{3,})\s*$/.exec(lines.at(-1) ?? "");
  const closed = Boolean(opening && closing && lines.length > 1 && opening[1][0] === closing[1][0] && closing[1].length >= opening[1].length);

  if (language === "quiz") {
    const quizKey = `${controls.prefix}:${startOffset ?? 0}`;
    const legacyQuizKey = controls.answers.length && startLine !== undefined && startColumn !== undefined
      ? `${controls.prefix}:${getLegacyQuizOffset(sourceText, startLine, startColumn)}`
      : undefined;
    return <ChatQuiz key={`${quizKey}:${raw}`} {...controls} quizKey={quizKey} legacyQuizKey={legacyQuizKey} raw={raw} pending={isStreaming && !closed} />;
  }
  if (language === "choice") return <ChatStoryChoices raw={raw} pending={isStreaming && !closed} {...storyControls} disabled={isStreaming || storyControls.disabled} />;
  if (language === "sentence") return <ChatSentence raw={raw} pending={isStreaming && !closed} onFollowUp={onFollowUp} />;
  return <ChatChart raw={raw} pending={isStreaming && !closed} />;
}

function MarkdownCodePre({
  code,
  language,
  startOffset,
  endOffset,
}: {
  code: string;
  language: string;
  startOffset?: number;
  endOffset?: number;
}) {
  const { text, isStreaming } = useContext(MarkdownStreamContext);
  const streaming = isStreaming && !isCodeFenceClosed(text, startOffset, endOffset);
  return (
    <div className="not-prose my-4">
      <CodeBlock code={code} language={language} streaming={streaming} />
    </div>
  );
}

const MarkdownPre: NonNullable<Components["pre"]> = ({ children, node, ...props }) => {
  if (isValidElement<ComponentProps<"code">>(children) && SPECIAL_CARD_CLASSES.has(children.props.className ?? "")) {
    return (
      <MarkdownSpecialPre
        className={children.props.className ?? ""}
        raw={String(children.props.children).replace(/\n$/, "")}
        startOffset={node?.position?.start.offset}
        endOffset={node?.position?.end.offset}
        startLine={node?.position?.start.line}
        startColumn={node?.position?.start.column}
      />
    );
  }
  if (isValidElement<ComponentProps<"code">>(children) && children.props.className) {
    return (
      <MarkdownCodePre
        code={String(children.props.children).replace(/\n$/, "")}
        language={extractCodeLanguage(children.props.className)}
        startOffset={node?.position?.start.offset}
        endOffset={node?.position?.end.offset}
      />
    );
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

const MemoizedMarkdownBody = memo(function MemoizedMarkdownBody({
  normalized,
}: {
  normalized: string;
}) {
  return (
    <div className="markdown-content prose prose-base max-w-none">
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={MARKDOWN_COMPONENTS}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
});

export const MarkdownContent = memo(function MarkdownContent({
  text,
  isStreaming = false,
  quizControls,
  quizPrefix = "",
  onFollowUp,
  storyControls,
}: {
  text: string;
  isStreaming?: boolean;
  quizControls?: QuizControls;
  storyControls?: StoryChoiceControls;
  quizPrefix?: string;
  onFollowUp?: (prompt: string) => void;
}) {
  const normalized = useMemo(() => normalizeMarkdown(text), [text]);
  const streamContextValue = useMemo(
    () => ({ text: normalized, sourceText: text, isStreaming }),
    [normalized, text, isStreaming],
  );
  const quizAnswers = quizControls?.answers ?? EMPTY_QUIZ_ANSWERS;
  const quizDisabled = quizControls?.disabled ?? true;
  const quizOnSubmit = quizControls?.onSubmit;
  const quizOnFollowUp = quizControls?.onFollowUp;
  const quizContextValue = useMemo(
    () => ({
      answers: quizAnswers,
      disabled: quizDisabled,
      onSubmit: quizOnSubmit,
      onFollowUp: quizOnFollowUp,
      prefix: quizPrefix,
    }),
    [quizAnswers, quizDisabled, quizOnSubmit, quizOnFollowUp, quizPrefix],
  );
  const storyDisabled = storyControls?.disabled ?? true;
  const storyReply = storyControls?.reply;
  const storyOnChoose = storyControls?.onChoose;
  const storyContextValue = useMemo(
    () => ({
      disabled: storyDisabled,
      reply: storyReply,
      onChoose: storyOnChoose,
    }),
    [storyDisabled, storyReply, storyOnChoose],
  );
  const followUpValue = isStreaming ? undefined : onFollowUp;

  return (
    <MarkdownStreamContext.Provider value={streamContextValue}>
      <QuizContext.Provider value={quizContextValue}>
        <StoryChoiceContext.Provider value={storyContextValue}>
          <FollowUpContext.Provider value={followUpValue}>
            <MemoizedMarkdownBody normalized={normalized} />
          </FollowUpContext.Provider>
        </StoryChoiceContext.Provider>
      </QuizContext.Provider>
    </MarkdownStreamContext.Provider>
  );
});
