export type UserMessageBlock =
  | { type: "paragraph"; content: string }
  | { type: "code"; content: string };

export interface ClipboardHint {
  types?: readonly string[];
  html?: string;
}

const OPENING_FENCE_RE = /^[ ]{0,3}(`{3,}|~{3,})/;

function getClosingFencePattern(marker: string): RegExp {
  const char = marker[0];
  const escaped = char === "`" ? "`" : "~";
  return new RegExp(`^[ ]{0,3}${escaped}{${marker.length},}[ \\t]*$`);
}

function stripHtmlWrapper(html: string): string {
  const fragmentMatch = /<!--StartFragment-->([\s\S]*?)<!--EndFragment-->/i.exec(html);
  const body = fragmentMatch ? fragmentMatch[1] : html;
  return body
    .replace(/<!doctype[^>]*>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<meta[^>]*>/gi, "")
    .replace(/<\/?(?:html|body)[^>]*>/gi, "")
    .trim();
}

export function isCodeClipboard({ types, html }: ClipboardHint): boolean {
  if (types?.includes("vscode-editor-data")) return true;
  if (!html) return false;
  const fragment = stripHtmlWrapper(html);
  if (!fragment) return false;
  if (/^<pre\b[^>]*>[\s\S]*<\/pre>$/i.test(fragment)) return true;
  if (/^<code\b[^>]*>[\s\S]*<\/code>$/i.test(fragment) && /\r|\n|<br\b/i.test(fragment)) {
    return true;
  }
  return false;
}

/**
 * Normalize pasted text for chat input:
 * - Unifies CRLF/CR to LF
 * - Leaves single-line pastes and code-editor pastes untouched
 * - Removes empty blank lines in prose while keeping blank lines inside fenced code blocks
 */
export function normalizePastedText(
  text: string,
  options?: { preserveBlankLines?: boolean },
): string {
  const normalizedNewlines = text.replace(/\r\n?/g, "\n");
  if (!normalizedNewlines.includes("\n") || options?.preserveBlankLines) {
    return normalizedNewlines;
  }

  const lines = normalizedNewlines.split("\n");
  const output: string[] = [];
  let activeFenceClose: RegExp | null = null;

  for (const line of lines) {
    if (activeFenceClose) {
      output.push(line);
      if (activeFenceClose.test(line)) {
        activeFenceClose = null;
      }
      continue;
    }

    const fenceMatch = OPENING_FENCE_RE.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const info = line.slice(fenceMatch[0].length);
      if (marker[0] !== "`" || !info.includes("`")) {
        activeFenceClose = getClosingFencePattern(marker);
        output.push(line.replace(/[ \t]+$/, ""));
        continue;
      }
    }

    const trimmedEnd = line.replace(/[ \t]+$/, "");
    if (trimmedEnd.length === 0) continue;
    output.push(trimmedEnd);
  }

  return output.join("\n");
}

export function applyPastedText({
  currentValue,
  selectionStart,
  selectionEnd,
  pastedText,
  maxLength,
  preserveBlankLines = false,
}: {
  currentValue: string;
  selectionStart: number;
  selectionEnd: number;
  pastedText: string;
  maxLength: number;
  preserveBlankLines?: boolean;
}): { value: string; cursor: number; changedFromNative: boolean } {
  const nativeText = pastedText.replace(/\r\n?/g, "\n");
  const normalized = normalizePastedText(pastedText, { preserveBlankLines });
  const start = Math.max(0, Math.min(selectionStart, currentValue.length));
  const end = Math.max(start, Math.min(selectionEnd, currentValue.length));
  const before = currentValue.slice(0, start);
  const after = currentValue.slice(end);
  const available = Math.max(0, maxLength - before.length - after.length);
  const inserted = normalized.slice(0, available);

  return {
    value: `${before}${inserted}${after}`,
    cursor: before.length + inserted.length,
    changedFromNative: normalized !== nativeText,
  };
}

/**
 * Split a sent user message into displayable paragraphs and fenced code blocks.
 * Collapses blank lines in prose so both newly sent and legacy messages render cleanly.
 */
export function splitUserMessageBlocks(text: string): UserMessageBlock[] {
  const normalized = text.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const blocks: UserMessageBlock[] = [];
  let activeFenceClose: RegExp | null = null;
  let codeLines: string[] = [];

  for (const line of lines) {
    if (activeFenceClose) {
      codeLines.push(line);
      if (activeFenceClose.test(line)) {
        blocks.push({ type: "code", content: codeLines.join("\n") });
        codeLines = [];
        activeFenceClose = null;
      }
      continue;
    }

    const fenceMatch = OPENING_FENCE_RE.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const info = line.slice(fenceMatch[0].length);
      if (marker[0] !== "`" || !info.includes("`")) {
        activeFenceClose = getClosingFencePattern(marker);
        codeLines = [line];
        continue;
      }
    }

    const trimmedEnd = line.replace(/[ \t]+$/, "");
    if (trimmedEnd.trim().length === 0) continue;
    blocks.push({ type: "paragraph", content: trimmedEnd });
  }

  if (codeLines.length > 0) {
    blocks.push({ type: "code", content: codeLines.join("\n") });
  }

  if (blocks.length === 0 && normalized.length > 0) {
    return [{ type: "paragraph", content: normalized }];
  }

  return blocks;
}
