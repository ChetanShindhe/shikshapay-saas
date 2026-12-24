export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err, _req, res, _next) {
  console.error("[ShikshaPay Backend Error]", err);

  const message = err instanceof Error ? err.message : "Unexpected server error";

  if (
    message.includes("MONGODB_URI") ||
    message.includes("Server selection timed out") ||
    message.includes("ECONNREFUSED") ||
    message.includes("MongooseServerSelectionError")
  ) {
    return res.status(503).json({ error: message });
  }

  if (err && typeof err === "object" && err.code === 11000) {
    return res
      .status(409)
      .json({ error: "A record with this unique identifier already exists." });
  }

  if (err instanceof Error && err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }

  return res.status(500).json({ error: message });
}
