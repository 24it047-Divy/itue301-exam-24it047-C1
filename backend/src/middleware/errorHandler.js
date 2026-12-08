/**
 * Handles unmatched routes with a 404 JSON response.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global Express error-handling middleware covering Mongoose validation,
 * duplicate keys, invalid ObjectIds, malformed JSON, and unexpected errors.
 */
export function errorHandler(err, req, res, _next) {
  console.error("Unhandled error:", err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON request body" });
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join("; ") });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ error: `Invalid ${err.path || "ID"} format` });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const fieldList = fields.length > 0 ? fields.join(", ") : "resource";
    return res.status(409).json({ error: `Duplicate value for ${fieldList}` });
  }

  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message = statusCode === 500 ? "Internal server error" : err.message;

  return res.status(statusCode).json({ error: message });
}
