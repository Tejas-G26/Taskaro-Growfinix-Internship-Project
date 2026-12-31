// Route/response contract test: mock MongoDB's model operations, not Express.
const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Task = require("../src/models/task.model");
const app = require("../src/app");

test("CRUD route contract with isolated model mocks", async (t) => {
  const stored = new Map();
  Object.defineProperty(mongoose.connection, "readyState", { configurable: true, get: () => 1 });
  t.after(() => { delete mongoose.connection.readyState; });
  t.mock.method(Task, "create", async (data) => {
    const now = new Date();
    const doc = new Task({ ...data, createdAt: now, updatedAt: now });
    await doc.validate();
    doc.save = async () => {
      await doc.validate();
      doc.updatedAt = new Date();
      return doc;
    };
    stored.set(String(doc._id), doc);
    return doc;
  });
  t.mock.method(Task, "find", () => ({ sort: async () => [...stored.values()] }));
  t.mock.method(Task, "findById", async (id) => stored.get(id) || null);
  t.mock.method(Task, "findByIdAndDelete", async (id) => {
    const doc = stored.get(id);
    stored.delete(id);
    return doc || null;
  });

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => { server.once("listening", resolve); server.once("error", reject); });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = "http://127.0.0.1:" + server.address().port;
  async function request(path, method = "GET", body, contentType = "application/json") {
    const response = await fetch(url + path, {
      method,
      ...(body === undefined ? {} : { headers: { "Content-Type": contentType }, body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json(), location: response.headers.get("location") };
  }
  assert.equal((await request("/api/health")).status, 200);
  assert.equal((await request("/api/tasks")).body.count, 0);
  const create = await request("/api/tasks", "POST", {
    title: "Practice REST", deadline: "2027-01-15", status: "in-progress", checklist: [{ text: "Test routes" }],
  });
  assert.equal(create.status, 201);
  const { id } = create.body.data;
  const path = "/api/tasks/" + id;
  assert.equal(create.location, path);
  assert.equal((await request("/api/tasks")).body.count, 1);
  assert.equal((await request(path)).body.data.title, "Practice REST");
  const update = await request(path, "PATCH", { status: "completed" });
  assert.equal(update.status, 200);
  assert.equal(update.body.data.previousStatus, "in-progress");
  assert.equal(update.body.data.status, "completed");
  assert.equal((await request(path, "PATCH", { status: update.body.data.previousStatus })).body.data.status, "in-progress");
  const replace = await request(path, "PUT", { title: "New task title", deadline: "2027-01-16" });
  assert.equal(replace.status, 200);
  assert.equal(replace.body.data.title, "New task title");
  assert.equal(replace.body.data.status, "pending");
  assert.deepEqual(replace.body.data.checklist, []);
  assert.equal((await request(path, "PATCH", {})).status, 400);
  // Request validation also rejects unsafe or incorrectly typed values.
  const invalidBodies = [
    { title: "Test", deadline: "2027-02-30" },
    { title: 123, deadline: "2027-01-15" },
    { title: "Test", deadline: "2027-01-15", createdAt: 123 },
    { title: "Test", deadline: "2027-01-15", status: { $ne: "completed" } },
    { title: "Test", deadline: "2027-01-15", checklist: [{ text: "Step", done: "true" }] },
    { title: "Test", deadline: "2027-01-15", checklist: [{ text: "Step" }, { text: "Step" }] },
  ];
  for (const input of invalidBodies) {
    assert.equal((await request("/api/tasks", "POST", input)).status, 400);
  }
  assert.equal((await request("/api/tasks?status[$ne]=completed")).status, 400);
  assert.equal((await request("/api/tasks?status=pending&status=completed")).status, 400);
  assert.equal((await request(path, "PATCH", { priority: "invalid" })).status, 400);

  assert.equal((await request("/api/tasks/invalid")).status, 400);
  assert.equal((await request("/api/tasks?sort=unknown")).status, 400);
  assert.equal((await request("/api/tasks", "POST", { title: "No date" })).status, 400);
  assert.equal((await request("/api/tasks", "POST", "text", "text/plain")).status, 415);
  assert.equal((await request(path, "DELETE")).status, 200);
  assert.equal((await request(path)).status, 404);
  assert.equal((await request(path, "DELETE")).status, 404);
});
