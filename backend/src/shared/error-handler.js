import { HttpError } from "./http-errors.js";

export function errorHandler(err, req, res, _next) {
  // Minimalist logging (avoid request logger dependency)
  console.error("request_error", err);

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      details: err.details
    });
  }

  return res.status(500).json({ error: "Internal Server Error" });
}
