import test from "node:test";
import assert from "node:assert/strict";
import { __internal } from "./aiService.js";

test("parseJsonLoose parses raw JSON", () => {
  const { parseJsonLoose } = __internal();
  const parsed = parseJsonLoose('{"tasks":[{"day":1}]}');
  assert.equal(Array.isArray(parsed.tasks), true);
});

test("parseJsonLoose parses embedded JSON object", () => {
  const { parseJsonLoose } = __internal();
  const parsed = parseJsonLoose("model output: {\"score\":91,\"feedback\":\"ok\",\"improvements\":[],\"next_step\":\"continue\"}");
  assert.equal(parsed.score, 91);
});

test("validateFeaturePayload enforces required shapes", () => {
  const { validateFeaturePayload } = __internal();
  assert.equal(validateFeaturePayload("generate-questions", { questions: [] }), true);
  assert.equal(validateFeaturePayload("generate-questions", { nope: [] }), false);
  assert.equal(validateFeaturePayload("evaluate-task", { score: 77, feedback: "a" }), true);
  assert.equal(validateFeaturePayload("evaluate-task", { score: "x", feedback: "a" }), false);
});

test("makeFallback returns stable payloads", () => {
  const { makeFallback } = __internal();
  const tasks = makeFallback("generate-tasks", {});
  assert.equal(Array.isArray(tasks.tasks), true);
  const analysis = makeFallback("analyze-test", {});
  assert.equal(Array.isArray(analysis.recommended_careers), true);
});
