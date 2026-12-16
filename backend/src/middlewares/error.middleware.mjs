import env from "../config/env.mjs";

const GENERIC_500_MESSAGE = "Internal server error";

// Logs only method, path (without query string), status, and stack.
// Never logs the body, cookies, headers, or tokens.
const logServerError = (err, req, statusCode) => {
  const path = req.originalUrl.split("?")[0];
  console.error(
    `[error] ${req.method} ${path} -> ${statusCode}\n${err?.stack ?? err?.message ?? err}`,
  );
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err?.statusCode || 500;
  const INVALID_JSON_MESSAGE = "Request body is not valid JSON";

  if (statusCode >= 500) logServerError(err, req, statusCode);

  // Unexpected errors (no statusCode, so 500) must not leak raw details.
  // env.nodeEnv is read per request on purpose, so tests can switch it.
  if (statusCode === 500 && env.nodeEnv === "production") {
    return res
      .status(500)
      .json({ status: "error", message: GENERIC_500_MESSAGE });
  }

  res.status(statusCode).json({
    status: "error", // always "error", also for errors from body-parser
    message:
      err?.type === "entity.parse.failed"
        ? INVALID_JSON_MESSAGE
        : err?.message || "Internal Server Error",
    ...(env.nodeEnv === "development" && { stack: err?.stack }),
  });
};

export default errorHandler;
