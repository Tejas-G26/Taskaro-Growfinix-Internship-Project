// Check input types before Mongoose can automatically convert them.
// The model checks field lengths, required values, dates and allowed choices.
function validateTask(req, res, next) {
  if (!req.is("application/json")) {
    return res.status(415).json({
      success: false,
      message: "Content-Type must be application/json",
    });
  }

  const task = req.body;
  const fields = ["title", "description", "subject", "deadline", "category",
    "priority", "status", "checklist"];

  function invalid(field, message) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: [{ field, message }],
    });
  }

  if (!task || typeof task !== "object" || Array.isArray(task)) {
    return invalid("body", "Send a JSON object");
  }

  if (req.method !== "PATCH") {
    if (!task.title) return invalid("title", "Title is required");
    if (!task.deadline) return invalid("deadline", "Deadline is required");
  }

  if (Object.keys(task).length === 0) {
    return invalid("body", "Provide at least one field");
  }

  for (const field of Object.keys(task)) {
    if (!fields.includes(field)) return invalid(field, "Unknown or read-only field");

    if (field !== "checklist" && typeof task[field] !== "string") {
      return invalid(field, "Must be a string");
    }
  }

  if (task.checklist !== undefined) {
    if (!Array.isArray(task.checklist)) return invalid("checklist", "Must be an array");
    if (task.checklist.length > 10) return invalid("checklist", "Maximum 10 steps");

    for (const item of task.checklist) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return invalid("checklist", "Each step must be an object");
      }
      for (const field of Object.keys(item)) {
        if (!["id", "text", "done"].includes(field)) {
          return invalid("checklist", "Unknown field: " + field);
        }
      }
      if (typeof item.text !== "string" || !item.text.trim()) {
        return invalid("checklist", "Each step needs text");
      }
      if (item.id !== undefined && (typeof item.id !== "string" || !item.id.trim())) {
        return invalid("checklist", "Checklist ID must be a non-empty string");
      }
      if (item.done !== undefined && typeof item.done !== "boolean") {
        return invalid("checklist", "done must be true or false");
      }
    }
  }

  next();
}

// A MongoDB ObjectId contains 24 hexadecimal characters.
function validateId(req, res, next) {
  if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid task ID" });
  }
  next();
}

module.exports = { validateTask, validateId };
