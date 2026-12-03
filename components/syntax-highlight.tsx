"use client";

import { memo, useMemo, useState, type CSSProperties } from "react";
import { Check, Copy } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

const DEFAULT_PRE_STYLE: CSSProperties = {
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

const DEFAULT_CODE_TAG_STYLE: CSSProperties = {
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

export interface SyntaxHighlightBodyProps {
  code: string;
  language: string;
  preStyle?: CSSProperties;
  codeStyle?: CSSProperties;
}

export const SyntaxHighlightBody = memo(function SyntaxHighlightBody({
  code,
  language,
  preStyle = DEFAULT_PRE_STYLE,
  codeStyle = DEFAULT_CODE_TAG_STYLE,
}: SyntaxHighlightBodyProps) {
  const codeTagProps = useMemo(
    () => ({
      className: language ? `language-${language}` : undefined,
      style: codeStyle,
    }),
    [language, codeStyle],
  );

  return (
    <SyntaxHighlighter
      style={oneDark}
      language={language || "text"}
      PreTag="div"
      customStyle={preStyle}
      codeTagProps={codeTagProps}
    >
      {code}
    </SyntaxHighlighter>
  );
});

interface SyntaxHighlightProps {
  code: string;
  language: string;
}

export const SyntaxHighlight = memo(function SyntaxHighlight({
  code,
  language,
}: SyntaxHighlightProps) {
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("复制代码失败:", error);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--divider)] bg-[#1d2421] [contain:layout_style]">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.04] px-4 py-2">
        <span className="font-mono text-xs font-medium tracking-wide text-[#9db1a8]">
          {language || "code"}
        </span>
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
      </div>
      <SyntaxHighlightBody code={code} language={language} />
    </div>
  );
});
