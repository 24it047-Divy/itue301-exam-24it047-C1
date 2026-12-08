/**
 * Handles unmatched routes with a 404 JSON response.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global Express error-handling middleware.
 */
export function errorHandler(err, req, res, _next) {
  console.error("Unhandled error:", err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON request body" });
  }

  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message = statusCode === 500 ? "Internal server error" : err.message;

  return res.status(statusCode).json({ error: message });
}
