import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";

let server;
let baseUrl;
let token;

async function post(path, body, auth = true) {
  const headers = { "Content-Type": "application/json" };
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  const resp = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body || {})
  });
  const json = await resp.json().catch(() => ({}));
  return { status: resp.status, json };
}

test.before(async () => {
  const app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  const signup = await post(
    "/auth/signup",
    {
      name: "AI Route Tester",
      email: `airoute_${Date.now()}@example.com`,
      password: "Test1234!",
      securityQuestion: "pet",
      securityAnswer: "cat"
    },
    false
  );
  assert.equal(signup.status, 200);
  token = signup.json?.data?.token;
  assert.ok(token);
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test("smoke: /api/ai/generate-questions", async () => {
  const r = await post("/api/ai/generate-questions", { career: "Software Developer", user_data: {}, progress_data: {} });
  assert.equal(r.status, 200);
  assert.equal(Array.isArray(r.json?.data?.questions), true);
});

test("smoke: /api/ai/generate-scenarios", async () => {
  const r = await post("/api/ai/generate-scenarios", { career: "Software Developer", user_data: {}, progress_data: {} });
  assert.equal(r.status, 200);
  assert.equal(Array.isArray(r.json?.data?.scenarios), true);
});

test("smoke: /api/ai/analyze-test", async () => {
  const r = await post("/api/ai/analyze-test", { user_data: { responses: [] } });
  assert.equal(r.status, 200);
  assert.equal(Array.isArray(r.json?.data?.recommended_careers), true);
});

test("smoke: /api/ai/generate-tasks", async () => {
  const r = await post("/api/ai/generate-tasks", { career: "Data Analyst", user_data: {} });
  assert.equal(r.status, 200);
  assert.equal(Array.isArray(r.json?.data?.tasks), true);
});

test("smoke: /api/ai/evaluate-task", async () => {
  const r = await post("/api/ai/evaluate-task", { task_data: { title: "Task" } });
  assert.equal(r.status, 200);
  assert.equal(typeof r.json?.data?.feedback, "string");
});

test("smoke: /api/ai/dashboard-analysis", async () => {
  const r = await post("/api/ai/dashboard-analysis", { progress_data: { streak: 3 } });
  assert.equal(r.status, 200);
  assert.equal(Array.isArray(r.json?.data?.recommendations), true);
});

test("smoke: /api/ai/generate-portfolio", async () => {
  const r = await post("/api/ai/generate-portfolio", { task_data: { completed: [] } });
  assert.equal(r.status, 200);
  assert.equal(Array.isArray(r.json?.data?.projects), true);
});
