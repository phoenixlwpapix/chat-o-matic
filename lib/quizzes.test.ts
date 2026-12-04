import { describe, expect, it } from "vitest";
import { parseQuiz, isCorrectAnswer, readQuizAnswers, describeQuizAnswer, withQuizAnswerContext, shuffleQuizCardOptions, QUIZ_FOLLOW_UP_PROMPTS, LEGACY_QUIZ_FOLLOW_UP_PROMPTS, isQuizExplanationReply, isNextQuizPrompt, buildQuizSessionPrompt, buildQuizContinuationPrompt, type QuizCard, type QuizSpec } from "./quizzes";
import { normalizeSessions, toStoredMessages, upsertSession } from "./chat-history";
import { buildChatSystemPrompt } from "./search-modes";
import { parseChatRequest } from "./chat-request";
import { convertToModelMessages, type UIMessage } from "ai";

const question = { type: "single", question: "哪个是质数？", options: ["9", "11", "15"], answer: [1], explanation: "11只有两个正因数。" };
const raw = JSON.stringify(question);
const response = { key: "0:0", raw, selected: [1] };

describe("interactive quizzes", () => {
  it("continues reading as shared-passage groups rather than rotating isolated questions", () => {
    const card = (id: string, questionText: string): UIMessage => ({ id, role: "assistant", parts: [{ type: "text", text: `\`\`\`quiz\n${JSON.stringify({ ...question, question: questionText })}\n\`\`\`` }] });
    const next: UIMessage = { id: "next", role: "user", parts: [{ type: "text", text: QUIZ_FOLLOW_UP_PROMPTS.next }] };
    const reading = card("a", "Read the passage: A short story. What is the character preparing to do?");
    expect(buildQuizContinuationPrompt([reading, next])).toContain("默认一篇材料配3道小题");
    expect(buildQuizContinuationPrompt([reading, card("b", "Read the passage: A new story."), next])).toContain("组内必须共用文章");
    expect(buildQuizContinuationPrompt([reading, card("math", "三角形内角和是多少？"), next])).toBe("");
    expect(buildQuizContinuationPrompt([reading, { ...next, parts: [{ type: "text", text: QUIZ_FOLLOW_UP_PROMPTS.explain }] }])).toBe("");
    expect(buildQuizContinuationPrompt([card("bad", "普通题目"), next])).toBe("");
  });

  it("recognizes a card explanation reply after history restore without adding actions to unrelated replies", () => {
    const messages: UIMessage[] = [
      { id: "explain", role: "user", parts: [{ type: "text", text: QUIZ_FOLLOW_UP_PROMPTS.explain }] },
      { id: "reply", role: "assistant", parts: [{ type: "text", text: "讲解" }] },
      { id: "other", role: "user", parts: [{ type: "text", text: "你好" }] },
      { id: "greeting", role: "assistant", parts: [{ type: "text", text: "你好" }] },
    ];
    expect(isQuizExplanationReply(messages, "reply")).toBe(true);
    expect(isQuizExplanationReply(messages, "greeting")).toBe(false);
    expect(isQuizExplanationReply(messages, "explain")).toBe(false);
    expect(isQuizExplanationReply(messages, "missing")).toBe(false);
    const restored = normalizeSessions([{ id: "s", title: "讲解", createdAt: 1, updatedAt: 1, messages: toStoredMessages(messages.slice(0, 2)) }]);
    expect(isQuizExplanationReply(restored[0].messages, "reply")).toBe(true);
  });

  it("keeps a request for a new card last after a wrong answer, even at the end of a quiz", async () => {
    const messages: UIMessage[] = [
      { id: "start", role: "user", parts: [{ type: "text", text: "只做一道质数题。" }] },
      { id: "q", role: "assistant", parts: [{ type: "text", text: `\`\`\`quiz\n${raw}\n\`\`\`` }], metadata: { quizAnswers: [{ ...response, selected: [0] }] } },
      { id: "next", role: "user", parts: [{ type: "text", text: QUIZ_FOLLOW_UP_PROMPTS.next }] },
    ];
    const context = withQuizAnswerContext(messages);
    expect(context[2].parts).toEqual([{ type: "text", text: describeQuizAnswer(parseQuiz(raw)!, [0]) }]);
    const converted = await convertToModelMessages(context);
    expect(JSON.stringify(converted.at(-1))).toContain(QUIZ_FOLLOW_UP_PROMPTS.next);
    expect(isNextQuizPrompt(QUIZ_FOLLOW_UP_PROMPTS.next)).toBe(true);
    expect(isNextQuizPrompt(LEGACY_QUIZ_FOLLOW_UP_PROMPTS.next)).toBe(true);
    const sessionPrompt = buildQuizSessionPrompt(messages);
    expect(sessionPrompt).toContain("主动追加");
    expect(sessionPrompt).toContain("必须直接输出新的 quiz 卡片");
    expect(buildQuizSessionPrompt([{ id: "u", role: "user", parts: [{ type: "text", text: "你好" }] }])).toBe("");
    expect(buildQuizSessionPrompt([...messages.slice(0, 2), { id: "e", role: "user", parts: [{ type: "text", text: QUIZ_FOLLOW_UP_PROMPTS.explain }] }])).toContain("不要出新题");
    expect(buildQuizSessionPrompt([{ id: "t", role: "user", parts: [{ type: "text", text: "根据刚才讲的内容，出题考考我吧。" }] }])).toContain("优先使用 quiz 互动答题卡");
  });

  it("provides saved answers only to model context without mutating visible messages", async () => {
    const messages: UIMessage[] = [
      { id: "q", role: "assistant", parts: [{ type: "text", text: `\`\`\`quiz\n${raw}\n\`\`\`` }], metadata: { quizAnswers: [response] } },
      { id: "next", role: "user", parts: [{ type: "text", text: "为什么错了？" }] },
    ];
    const snapshot = JSON.stringify(messages);
    const context = withQuizAnswerContext(messages);
    expect(messages).toHaveLength(2);
    expect(JSON.stringify(messages)).toBe(snapshot);
    expect(context).toHaveLength(3);
    expect(context[1].parts).toEqual([{ type: "text", text: describeQuizAnswer(parseQuiz(raw)!, [1]) }]);
    expect((await convertToModelMessages(context)).at(-1)?.role).toBe("user");
    const stale: UIMessage = { ...messages[0], parts: [{ type: "text", text: "新题目" }] };
    expect(withQuizAnswerContext([stale])).toHaveLength(1);
  });

  it("accepts saved quiz metadata and consecutive submission/follow-up messages in chat requests", async () => {
    const result = await parseChatRequest(new Request("http://localhost/api/chat", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "chat", trigger: "submit-message", messages: [
        { id: "q", role: "assistant", parts: [{ type: "text", text: `\`\`\`quiz\n${raw}\n\`\`\`` }], metadata: { quizAnswers: [response] } },
        { id: "a", role: "user", parts: [{ type: "text", text: "我的选择：B" }] },
        { id: "next", role: "user", parts: [{ type: "text", text: "请出下一题" }] },
      ] }),
    }));
    expect(result.messages).toHaveLength(3);
    const converted = await convertToModelMessages(result.messages);
    expect(converted.at(-1)?.role).toBe("user");
  });

  it("validates the three question types and rejects invalid indices and shapes", () => {
    expect(parseQuiz(raw)).not.toBeNull();
    const parse = (changes: Record<string, unknown>) => parseQuiz(JSON.stringify({ ...question, ...changes }));
    expect(parse({ type: "multiple", answer: [0, 1] })).not.toBeNull();
    expect(parse({ type: "boolean", options: ["正确", "错误"], answer: [0] })).not.toBeNull();
    for (const changes of [{ type: "free" }, { answer: [3] }, { answer: [0, 1] }, { answer: [] }, { answer: [1, 1] }, { options: ["a", "a"] }, { type: "boolean" }, { explanation: "" }, { html: "<script>" }]) {
      expect(parse(changes)).toBeNull();
    }
    expect(parseQuiz('{"type":')).toBeNull();
    expect(parseQuiz("x".repeat(10_001))).toBeNull();
  });

  it("grades multiple choice as an exact set, with no partial or duplicate credit", () => {
    const quiz = parseQuiz(JSON.stringify({ ...question, type: "multiple", answer: [0, 2] }))!;
    expect(isCorrectAnswer(quiz, [2, 0])).toBe(true);
    expect(isCorrectAnswer(quiz, [0])).toBe(false);
    expect(isCorrectAnswer(quiz, [0, 1, 2])).toBe(false);
    expect(isCorrectAnswer(quiz, [0, 0])).toBe(false);
  });

  it("sanitizes stored selections and ignores corrupt or oversized answer records", () => {
    expect(readQuizAnswers({ quizAnswers: [response] })).toEqual([response]);
    expect(readQuizAnswers({ quizAnswers: [{ ...response, selected: [9] }, { ...response, selected: [1, 1] }, { ...response, raw: "{}" }] })).toEqual([]);
    expect(readQuizAnswers(null)).toEqual([]);
    expect(readQuizAnswers({ quizAnswers: Array(12).fill(response) })).toHaveLength(8);
  });

  it("persists answers alongside search metadata and notices answer-only history changes", () => {
    const message = { id: "m", role: "assistant" as const, parts: [{ type: "text" as const, text: `\`\`\`quiz\n${raw}\n\`\`\`` }], metadata: { search: { sourceCount: 2 }, quizAnswers: [response] } };
    const saved = toStoredMessages([message]);
    expect(saved[0].metadata).toEqual(message.metadata);
    const initial = upsertSession([], "s", toStoredMessages([{ ...message, metadata: undefined }]), { personaId: "default", searchMode: "auto" }, 1);
    const updated = upsertSession(initial, "s", saved, { personaId: "default", searchMode: "auto" }, 2);
    expect(updated[0].updatedAt).toBe(2);
    expect(normalizeSessions(JSON.parse(JSON.stringify(updated)))[0].messages[0].metadata).toEqual(message.metadata);
    expect(normalizeSessions(initial)[0].messages[0].metadata).toBeUndefined();
  });

  it("includes one-at-a-time card instructions and keeps follow-up text within request limits", () => {
    const prompt = buildChatSystemPrompt("角色", "联网");
    expect(prompt).toContain("每次回答只出一道题");
    expect(prompt).toContain("纯文字自洽");
    expect(prompt).toContain("如图所示");
    const quiz = parseQuiz(JSON.stringify({ ...question, type: "multiple", question: "题".repeat(2000), options: Array.from({ length: 6 }, (_, i) => `${i}${"选".repeat(499)}`), answer: [0, 1, 2, 3, 4, 5] }))!;
    expect(describeQuizAnswer(quiz, quiz.answer).length).toBeLessThan(2500);
  });

  it("shuffles single, multiple, and grouped quiz options while remapping answers accurately", () => {
    // Deterministic Fisher-Yates values that reverse/rotate indices (never identity).
    const fixedRandom = () => 0;

    const single: QuizSpec = {
      type: "single",
      question: "下面哪个数是质数？",
      options: ["11", "9", "15", "21"],
      answer: [0],
      explanation: "11 只有 1 和自身两个正因数，所以是质数。",
    };
    const shuffledSingle = shuffleQuizCardOptions(single, fixedRandom) as QuizSpec;
    expect(shuffledSingle.options).not.toEqual(single.options);
    expect([...shuffledSingle.options].sort()).toEqual([...single.options].sort());
    expect(shuffledSingle.answer).toHaveLength(1);
    expect(shuffledSingle.options[shuffledSingle.answer[0]]).toBe("11");

    const multiple: QuizSpec = {
      type: "multiple",
      question: "下面哪些数是质数？",
      options: ["2", "9", "11", "15"],
      answer: [0, 2],
      explanation: "2 和 11 都是质数，9 和 15 都是合数。",
    };
    const shuffledMultiple = shuffleQuizCardOptions(multiple, fixedRandom) as QuizSpec;
    expect(shuffledMultiple.options).not.toEqual(multiple.options);
    expect(shuffledMultiple.answer).toEqual([...shuffledMultiple.answer].sort((a, b) => a - b));
    expect(shuffledMultiple.answer.map((index) => shuffledMultiple.options[index]).sort()).toEqual(["11", "2"]);

    const group: QuizCard = {
      type: "cloze",
      passage: "Tom [1] to school and [2] a book.",
      questions: [
        { type: "single", question: "第 1 空", options: ["walked", "walk", "walking", "walks"], answer: [0], explanation: "叙述过去发生的动作，使用过去式 walked。" },
        { type: "single", question: "第 2 空", options: ["read", "reads", "reading", "to read"], answer: [0], explanation: "与前文时态一致，使用过去式 read。" },
      ],
    };
    const shuffledGroup = shuffleQuizCardOptions(group, fixedRandom);
    expect("questions" in shuffledGroup).toBe(true);
    if ("questions" in shuffledGroup) {
      expect(shuffledGroup.passage).toBe(group.passage);
      expect(shuffledGroup.questions[0].options).not.toEqual(group.questions[0].options);
      expect(shuffledGroup.questions[0].options[shuffledGroup.questions[0].answer[0]]).toBe("walked");
      expect(shuffledGroup.questions[1].options).not.toEqual(group.questions[1].options);
      expect(shuffledGroup.questions[1].options[shuffledGroup.questions[1].answer[0]]).toBe("read");
    }
  });

  it("skips shuffling for boolean, positional, letter-prefixed, or letter-referenced explanations without false positives", () => {
    const fixedRandom = () => 0;

    const booleanQuiz: QuizSpec = {
      type: "boolean",
      question: "1 是质数。",
      options: ["正确", "错误"],
      answer: [1],
      explanation: "质数必须大于 1。",
    };
    expect(shuffleQuizCardOptions(booleanQuiz, fixedRandom)).toEqual(booleanQuiz);

    const positionalQuizzes: QuizSpec[] = [
      { type: "single", question: "下列说法正确的是？", options: ["地球绕太阳转", "月球绕地球转", "太阳是恒星", "以上都对"], answer: [3], explanation: "三条陈述都正确。" },
      { type: "single", question: "Which is true?", options: ["Sky is blue", "Grass is green", "Water is wet", "All of the above"], answer: [3], explanation: "Every statement is true." },
      { type: "single", question: "哪个成立？", options: ["条件1", "条件2", "A和B都正确", "都不正确"], answer: [2], explanation: "两条条件同时满足。" },
      { type: "single", question: "哪个是质数？", options: ["A. 11", "B. 9", "C. 15", "D. 21"], answer: [0], explanation: "11 是质数。" },
      { type: "single", question: "哪个是质数？", options: ["11", "9", "15", "21"], answer: [0], explanation: "11 只有 1 和自身两个因数，故选 A。" },
      { type: "single", question: "哪个是质数？", options: ["11", "9", "15", "21"], answer: [0], explanation: "A 项正确，其余三项均为合数。" },
      { type: "single", question: "Which is prime?", options: ["11", "9", "15", "21"], answer: [0], explanation: "Option A is prime because it has only two divisors." },
    ];
    for (const unsafeQuiz of positionalQuizzes) {
      expect(shuffleQuizCardOptions(unsafeQuiz, fixedRandom)).toEqual(unsafeQuiz);
    }

    const safeQuizzes: QuizSpec[] = [
      { type: "single", question: "成年人的年龄标准是？", options: ["18岁以上", "16岁以上", "14岁以上", "12岁以上"], answer: [0], explanation: "通常以 18 周岁为成年标准。" },
      { type: "single", question: "求电流大小", options: ["0.2 A", "0.1 A", "0.3 A", "0.6 A"], answer: [0], explanation: "总电阻 $R=30\\,\\Omega$，电流 $I=6/30=0.2\\,\\text{A}$。" },
      { type: "single", question: "Which is prime?", options: ["11", "9", "15", "21"], answer: [0], explanation: "The answer is a prime number, 11." },
    ];
    for (const safeQuiz of safeQuizzes) {
      const shuffled = shuffleQuizCardOptions(safeQuiz, fixedRandom) as QuizSpec;
      expect(shuffled.options).not.toEqual(safeQuiz.options);
      expect(shuffled.options[shuffled.answer[0]]).toBe(safeQuiz.options[safeQuiz.answer[0]]);
    }
  });
});
