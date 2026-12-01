"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface SyntaxHighlightProps {
  code: string;
  language: string;
}

export function SyntaxHighlight({ code, language }: SyntaxHighlightProps) {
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
    <div className="overflow-hidden rounded-2xl border border-[var(--divider)] bg-[#1d2421]">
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
      <SyntaxHighlighter
        style={oneDark}
        language={language || "text"}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: 0,
          padding: "1rem 1.125rem",
          background: "transparent",
          fontSize: "0.875rem",
          lineHeight: 1.65,
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
