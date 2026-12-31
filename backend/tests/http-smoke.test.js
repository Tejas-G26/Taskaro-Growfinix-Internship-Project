const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/app");
const Task = require("../src/models/task.model");

test("Mongoose model validates and serializes the frontend-compatible task", async () => {
  const now = new Date();
  const task = new Task({ title: "Learn APIs", deadline: "2028-02-29", createdAt: now, updatedAt: now });
  await task.validate();
  const data = task.toJSON();
  assert.equal(typeof data.id, "string");
  assert.equal(data.createdAt, now.getTime());
  assert.equal(data.updatedAt, now.getTime());
  assert.equal(data.deadline, "2028-02-29");
  assert.equal(data._id, undefined);
  assert.equal(data.status, "pending");
  await assert.rejects(new Task({ title: " ", deadline: "2028-02-30" }).validate(), { name: "ValidationError" });
});

test("Express responds correctly when MongoDB is offline; malformed and unknown requests are safe", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => { server.once("listening", resolve); server.once("error", reject); });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = "http://127.0.0.1:" + server.address().port;
  async function request(path, options) {
    const response = await fetch(url + path, options);
    return { status: response.status, body: await response.json() };
  }
  assert.deepEqual(await request("/api/health"), {
    status: 503, body: { success: false, message: "Database unavailable" },
  });
  assert.equal((await request("/api/tasks")).status, 503);
  assert.equal((await request("/not-a-route")).status, 404);
  assert.equal((await request("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" })).status, 400);
  assert.equal((await request("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "x".repeat(33000) }) })).status, 413);
  assert.equal((await request("/api/tasks", { headers: { Origin: "https://untrusted.invalid" } })).status, 403);
});
