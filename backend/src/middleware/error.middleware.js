// One error handler for all controller and JSON parsing errors.
// next(error) from a controller sends the error here.
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map(item => ({
      field: item.path,
      message: item.message,
    }));
    return res.status(400).json({ success: false, message: "Validation failed", errors });
  }

  if (error.name === "CastError" || error.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid request data" });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body too large" });
  }

  if (error.status === 415) {
    return res.status(415).json({ success: false, message: "Unsupported request format" });
  }

  if (error.name === "VersionError" || error.code === 11000) {
    return res.status(409).json({ success: false, message: "Task conflict. Reload and retry." });
  }

  if (error.name === "DocumentNotFoundError") {
    return res.status(404).json({ success: false, message: "Task not found" });
  }

  if (["MongoNetworkError", "MongoServerSelectionError", "MongooseServerSelectionError",
    "MongoNotConnectedError"].includes(error.name)) {
    return res.status(503).json({ success: false, message: "Database unavailable" });
  }

  // Do not send stack traces or database details to the client.
  console.error("API error:", error.name);
  res.status(500).json({ success: false, message: "Internal server error" });
}

module.exports = errorHandler;
