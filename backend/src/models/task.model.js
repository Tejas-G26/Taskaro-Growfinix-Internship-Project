const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

// Validate a date without converting the deadline to a different timezone.
function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Each task can contain a small checklist.
const checklistSchema = new mongoose.Schema({
  id: { type: String, default: () => randomUUID(), required: true, maxlength: 128 },
  text: { type: String, required: true, trim: true, maxlength: 100 },
  done: { type: Boolean, default: false },
}, { _id: false });

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: "", trim: true, maxlength: 500 },
  subject: { type: String, default: "", trim: true, maxlength: 60 },
  category: {
    type: String,
    enum: ["Academic", "Project", "Study", "Personal"],
    default: "Academic",
  },
  deadline: {
    type: String,
    required: true,
    validate: [isValidDate, "Use a valid YYYY-MM-DD date"],
  },
  priority: {
    type: String,
    enum: ["High", "Medium", "Low"],
    default: "Medium",
  },
  status: {
    type: String,
    enum: ["pending", "in-progress", "completed"],
    default: "pending",
  },
  previousStatus: {
    type: String,
    enum: ["pending", "in-progress"],
    default: "pending",
  },
  checklist: {
    type: [checklistSchema],
    default: [],
    validate: {
      validator(items) {
        const ids = new Set(items.map(item => item.id));
        const texts = new Set(items.map(item => item.text));
        return items.length <= 10 && ids.size === items.length && texts.size === items.length;
      },
      message: "Use at most 10 unique checklist steps",
    },
  },
}, {
  timestamps: true, // Adds createdAt and updatedAt automatically.
  optimisticConcurrency: true, // Prevents simultaneous edits from silently overwriting each other.
});

// Return the task in the format expected by the existing Taskaro frontend.
taskSchema.set("toJSON", {
  transform(doc, task) {
    task.id = task._id.toString();
    if (task.createdAt) task.createdAt = task.createdAt.getTime();
    if (task.updatedAt) task.updatedAt = task.updatedAt.getTime();
    delete task._id;
    delete task.__v;
    return task;
  },
});

module.exports = mongoose.model("Task", taskSchema);
