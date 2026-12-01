"use client";

import { Globe } from "lucide-react";
import type { UIMessage } from "ai";
import { getSearchSummary } from "@/lib/search-sources";

interface SourceListProps {
  parts: UIMessage["parts"];
  metadata?: unknown;
  isComplete: boolean;
}

export function SourceList({
  parts,
  metadata,
  isComplete,
}: SourceListProps) {
  const summary = getSearchSummary(parts, metadata);
  if (!summary || (!isComplete && summary.sourceCount === 0)) return null;
  const { sourceCount } = summary;

  return (
    <div className="mt-3 border-t border-[var(--divider)] pt-2.5">
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--source-border)] bg-[var(--source-bg)] px-2.5 py-1 text-xs font-medium text-[var(--source-text)] transition-[background-color,border-color] duration-150 hover:border-[var(--source-hover-border)] hover:bg-[var(--source-hover-bg)]">
        <Globe aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        <span>
          {sourceCount > 0 ? `已联网 · 参考 ${sourceCount} 个来源` : "已联网"}
        </span>
      </div>
    </div>
  );
}
