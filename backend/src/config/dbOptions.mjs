// Database options shared by the app pool (db.mjs) and the migration runner.
// Takes a plain env object, so the migration CLI does not need JWT_SECRET.

const CONNECT_TIMEOUT_MS = 10_000;
const IDLE_TIMEOUT_MS = 60_000;
const DEFAULT_CONNECTION_LIMIT = 5;

const buildSsl = (env) => {
  const flag = (env.DB_SSL ?? "").trim().toLowerCase();
  if (flag === "" || flag === "false") return undefined;
  if (flag !== "true") {
    throw new Error('Konfigurasi tidak valid: DB_SSL harus "true" atau "false".');
  }
  // Accepts real line breaks or literal "\n" (single-line env editors).
  const ca = env.DB_SSL_CA_PEM?.trim().replace(/\\n/g, "\n");
  return {
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
    ...(ca ? { ca } : {}),
  };
};

export const buildDbOptions = (env = process.env) => {
  const ssl = buildSsl(env);
  return {
    host: env.MYSQL_HOST,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    port: Number(env.MYSQL_PORT) || 3306,
    connectTimeout: CONNECT_TIMEOUT_MS,
    ...(ssl ? { ssl } : {}),
  };
};

export const buildPoolOptions = (env = process.env) => {
  const raw = env.DB_CONNECTION_LIMIT?.trim();
  const limit = raw ? Number(raw) : DEFAULT_CONNECTION_LIMIT;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error(
      "Konfigurasi tidak valid: DB_CONNECTION_LIMIT harus bilangan bulat 1-100.",
    );
  }
  return {
    connectionLimit: limit,
    // mysql2 only closes idle connections when maxIdle < connectionLimit.
    // Closing them early avoids reusing a connection a sleeping server dropped.
    maxIdle: limit - 1,
    idleTimeout: IDLE_TIMEOUT_MS,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    waitForConnections: true,
    queueLimit: 0,
  };
};
