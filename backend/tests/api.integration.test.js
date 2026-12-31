const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
require("dotenv").config();
const app = require("../src/app");

const uri = process.env.TEST_MONGODB_URI;

test("task routes: full CRUD, filtering, validation, CORS and error handling", { skip: !uri }, async (t) => {
  // Always create and clean up a randomly named test database, never the app database.
  await mongoose.connect(uri, {
    dbName: "taskaro_test_" + randomUUID().replaceAll("-", ""),
    serverSelectionTimeoutMS: 5000,
  });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  async function request(path, method = "GET", body, headers = {}) {
    const response = await fetch(base + path, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json(), headers: response.headers };
  }
  assert.equal((await request("/api/health")).status, 200);
  assert.equal((await request("/api/tasks")).body.count, 0);
  const created = await request("/api/tasks", "POST", {
    title: "Learn Node.js", deadline: "2027-01-15", subject: "JavaScript", priority: "High",
    status: "in-progress", checklist: [{ text: "Practice APIs" }],
  });
  assert.equal(created.status, 201);
  const task = created.body.data;
  assert.match(task.id, /^[0-9a-f]{24}$/);
  assert.equal(created.headers.get("location"), "/api/tasks/" + task.id);
  assert.equal(typeof task.createdAt, "number");
  assert.equal(task.deadline, "2027-01-15");
  assert.equal(task._id, undefined);
  const path = "/api/tasks/" + task.id;
  assert.equal((await request(path)).body.data.title, "Learn Node.js");
  assert.equal((await request("/api/tasks?status=in-progress&search=Node.js")).body.count, 1);
  assert.equal((await request("/api/tasks?search=Node*")).body.count, 0);
  assert.equal((await request("/api/tasks?status=wrong")).status, 400);
  const completed = await request(path, "PATCH", { status: "completed" });
  assert.equal(completed.body.data.previousStatus, "in-progress");
  const reopened = await request(path, "PATCH", { status: completed.body.data.previousStatus });
  assert.equal(reopened.body.data.status, "in-progress");
  const updatedChecklist = task.checklist.map((step) => ({ ...step, done: true }));
  const checked = await request(path, "PATCH", { checklist: updatedChecklist });
  assert.equal(checked.body.data.checklist[0].done, true);
  assert.equal((await request(path, "PATCH", { priority: "bad" })).status, 400);
  assert.equal((await request(path, "PUT", { title: "Updated" })).status, 400);
  const replaced = await request(path, "PUT", { title: "Updated", deadline: "2027-01-16" });
  assert.equal(replaced.status, 200);
  assert.equal(replaced.body.data.status, "pending");
  assert.deepEqual(replaced.body.data.checklist, []);
  assert.equal((await request("/api/tasks", "POST", {})).status, 400);
  assert.equal((await request("/api/tasks/nope")).status, 400);
  assert.equal((await request("/api/tasks", "POST", undefined, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await request("/unknown")).status, 404);
  assert.equal((await request("/api/tasks", "GET", undefined, { Origin: "https://other.invalid" })).status, 403);
  const malformed = await fetch(base + "/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" });
  assert.equal(malformed.status, 400);
  assert.equal((await request(path, "DELETE")).status, 200);
  assert.equal((await request(path)).status, 404);
  assert.equal((await request(path, "DELETE")).status, 404);
  assert.equal((await request("/api/tasks")).body.count, 0);
});
