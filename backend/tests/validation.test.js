const test = require("node:test");
const assert = require("node:assert/strict");
const Task = require("../src/models/task.model");

// These tests only check the Mongoose model. No database connection is needed.
const validTask = { title: "  Complete DBMS  ", deadline: "2028-02-29" };

test("Valid task is trimmed and gets default values", () => {
  const task = new Task(validTask);
  assert.equal(task.validateSync(), undefined);
  assert.equal(task.title, "Complete DBMS");
  assert.equal(task.status, "pending");
  assert.equal(task.priority, "Medium");
  assert.equal(task.category, "Academic");
});

test("Missing title or deadline is rejected", () => {
  const error = new Task({}).validateSync();
  assert.ok(error.errors.title);
  assert.ok(error.errors.deadline);
});

test("Invalid date is rejected, including impossible calendar dates", () => {
  for (const deadline of ["2027-02-29", "2028-04-31", "2028-2-9", "0000-01-01"]) {
    const task = new Task({ ...validTask, deadline });
    assert.ok(task.validateSync().errors.deadline);
  }
});

test("Invalid choices and excessive text lengths are rejected", () => {
  const task = new Task({
    ...validTask, title: "a".repeat(101), description: "a".repeat(501),
    subject: "a".repeat(61), status: "done", priority: "high", category: "other",
  });
  const errors = task.validateSync().errors;
  for (const field of ["title", "description", "subject", "status", "priority", "category"]) {
    assert.ok(errors[field]);
  }
});

test("Checklist generates IDs and defaults done to false", () => {
  const task = new Task({ ...validTask, checklist: [{ text: "Read notes" }] });
  assert.equal(task.validateSync(), undefined);
  assert.equal(typeof task.checklist[0].id, "string");
  assert.equal(task.checklist[0].done, false);
});

test("Checklist rejects duplicate steps and more than ten items", () => {
  const duplicate = new Task({ ...validTask, checklist: [{ text: "Repeat" }, { text: " Repeat " }] });
  assert.ok(duplicate.validateSync().errors.checklist);

  const tooMany = new Task({
    ...validTask, checklist: Array.from({ length: 11 }, (_, i) => ({ text: "Step " + i })),
  });
  assert.ok(tooMany.validateSync().errors.checklist);
});
