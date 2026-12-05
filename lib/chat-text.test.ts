import { describe, expect, it } from "vitest";
import {
  applyPastedText,
  isCodeClipboard,
  normalizePastedText,
  splitUserMessageBlocks,
} from "./chat-text";

describe("isCodeClipboard", () => {
  it("detects VS Code clipboard payloads", () => {
    expect(isCodeClipboard({ types: ["text/plain", "vscode-editor-data"] })).toBe(true);
  });

  it("detects preformatted HTML blocks", () => {
    expect(
      isCodeClipboard({
        html: "<html><body><!--StartFragment--><pre><code>const a = 1;\n\nconst b = 2;</code></pre><!--EndFragment--></body></html>",
      }),
    ).toBe(true);
  });

  it("does not misclassify rich prose paragraphs from AI replies", () => {
    expect(
      isCodeClipboard({
        html: "<html><body><!--StartFragment--><div><p><strong>李明：</strong>谢谢。</p></div><div><p><strong>小林：</strong>不客气。</p></div><!--EndFragment--></body></html>",
      }),
    ).toBe(false);
  });
});

describe("normalizePastedText", () => {
  it("removes blank lines between copied dialogue paragraphs", () => {
    const copied = [
      "李明：谢谢。顺便问一下，我这张借书卡上个月刚到期过，现在还能直接借吗？",
      "",
      "小林：如果过期了的话，系统会自动锁定。",
      "   ",
      "李明：原来这么方便，谢谢你！",
      "",
      "",
      "小林：不客气，随时来问我。",
      "",
    ].join("\r\n");

    expect(normalizePastedText(copied)).toBe(
      [
        "李明：谢谢。顺便问一下，我这张借书卡上个月刚到期过，现在还能直接借吗？",
        "小林：如果过期了的话，系统会自动锁定。",
        "李明：原来这么方便，谢谢你！",
        "小林：不客气，随时来问我。",
      ].join("\n"),
    );
  });

  it("leaves single-line pasted text untouched including surrounding spaces", () => {
    expect(normalizePastedText(" hello world ")).toBe(" hello world ");
  });

  it("preserves blank lines inside fenced code blocks while cleaning surrounding prose", () => {
    const text = [
      "请帮我检查这段代码：",
      "",
      "```ts",
      "function a() {}",
      "",
      "function b() {}",
      "```",
      "",
      "为什么报错？",
    ].join("\n");

    expect(normalizePastedText(text)).toBe(
      [
        "请帮我检查这段代码：",
        "```ts",
        "function a() {}",
        "",
        "function b() {}",
        "```",
        "为什么报错？",
      ].join("\n"),
    );
  });

  it("preserves code formatting when preserveBlankLines is true", () => {
    const code = "def a():\r\n    pass\r\n\r\ndef b():\r\n    pass";
    expect(normalizePastedText(code, { preserveBlankLines: true })).toBe(
      "def a():\n    pass\n\ndef b():\n    pass",
    );
  });

  it("keeps leading indentation for nested lists while stripping trailing spaces", () => {
    const list = "- 第一项   \n\n  - 子项一  \n\n  - 子项二";
    expect(normalizePastedText(list)).toBe("- 第一项\n  - 子项一\n  - 子项二");
  });
});

describe("applyPastedText", () => {
  it("inserts cleaned text at the cursor and respects maxLength without truncating text after cursor", () => {
    const result = applyPastedText({
      currentValue: "开头结尾",
      selectionStart: 2,
      selectionEnd: 2,
      pastedText: "甲\n\n乙\n\n丙",
      maxLength: 7,
    });

    expect(result).toEqual({
      value: "开头甲\n乙结尾",
      cursor: 5,
      changedFromNative: true,
    });
  });

  it("reports changedFromNative as false when no cleanup is needed", () => {
    const result = applyPastedText({
      currentValue: "",
      selectionStart: 0,
      selectionEnd: 0,
      pastedText: "第一行\r\n第二行",
      maxLength: 100,
    });

    expect(result.changedFromNative).toBe(false);
    expect(result.value).toBe("第一行\n第二行");
    expect(result.cursor).toBe(7);
  });
});

describe("splitUserMessageBlocks", () => {
  it("splits multi-line and blank-line-separated prose into clean paragraphs", () => {
    const message = "李明：你好。\n\n小林：你好！\n李明：再见。";
    expect(splitUserMessageBlocks(message)).toEqual([
      { type: "paragraph", content: "李明：你好。" },
      { type: "paragraph", content: "小林：你好！" },
      { type: "paragraph", content: "李明：再见。" },
    ]);
  });

  it("keeps fenced code blocks intact with their internal blank lines", () => {
    const message = "看下代码：\n\n```js\nconst a = 1;\n\nconst b = 2;\n```\n\n谢谢";
    expect(splitUserMessageBlocks(message)).toEqual([
      { type: "paragraph", content: "看下代码：" },
      { type: "code", content: "```js\nconst a = 1;\n\nconst b = 2;\n```" },
      { type: "paragraph", content: "谢谢" },
    ]);
  });

  it("handles single-line messages cleanly", () => {
    expect(splitUserMessageBlocks("简单提问")).toEqual([
      { type: "paragraph", content: "简单提问" },
    ]);
  });
});
