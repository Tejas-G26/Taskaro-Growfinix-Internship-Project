const Task = require("../models/task.model");

// POST /api/tasks — create a new task.
async function createTask(req, res, next) {
  try {
    const task = await Task.create(req.body);

    res.location("/api/tasks/" + task.id);
    res.status(201).json({ success: true, message: "Task created", data: task });
  } catch (error) {
    next(error);
  }
}

// GET /api/tasks — read all tasks (with optional filtering and search).
async function getTasks(req, res, next) {
  try {
    const { status, priority, category, subject, search, sort } = req.query;
    const filter = {};
    const allowed = {
      status: ["pending", "in-progress", "completed"],
      priority: ["High", "Medium", "Low"],
      category: ["Academic", "Project", "Study", "Personal"],
    };

    // Only use known, valid query fields in MongoDB.
    for (const field of Object.keys(req.query)) {
      const value = req.query[field];
      if (!["status", "priority", "category", "subject", "search", "sort"].includes(field)
          || typeof value !== "string" || !value.trim()) {
        return res.status(400).json({ success: false, message: "Invalid query: " + field });
      }
      if (allowed[field] && !allowed[field].includes(value)) {
        return res.status(400).json({ success: false, message: "Invalid " + field });
      }
    }
    if ((subject && subject.length > 60) || (search && search.length > 100)
        || (sort && !["newest", "deadline"].includes(sort))) {
      return res.status(400).json({ success: false, message: "Invalid search, subject or sort" });
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (subject) filter.subject = subject.trim();

    if (search) {
      // Escape special regex characters so search is treated as plain text.
      const text = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(text, "i");
      filter.$or = [
        { title: pattern }, { description: pattern },
        { subject: pattern }, { category: pattern },
      ];
    }

    const order = sort === "deadline"
      ? { deadline: 1, createdAt: -1, _id: -1 }
      : { createdAt: -1, _id: -1 };
    const tasks = await Task.find(filter).sort(order);

    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    next(error);
  }
}

// GET /api/tasks/:id — read one task.
async function getTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
}

// PUT/PATCH /api/tasks/:id — update a task.
async function updateTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    let updates = req.body;

    // PUT replaces all editable fields. PATCH changes only supplied fields.
    if (req.method === "PUT") {
      updates = {
        description: "", subject: "", category: "Academic",
        priority: "Medium", status: "pending", checklist: [],
        ...req.body,
      };
    }

    // Remember the last unfinished status, so the frontend can reopen a task.
    if (updates.status === "completed" && task.status !== "completed") {
      task.previousStatus = task.status;
    }

    task.set(updates);
    await task.save(); // Runs the Mongoose schema validation.

    res.status(200).json({ success: true, message: "Task updated", data: task });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/tasks/:id — remove a task.
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    res.status(200).json({ success: true, message: "Task deleted" });
  } catch (error) {
    next(error);
  }
}

module.exports = { createTask, getTasks, getTask, updateTask, deleteTask };
