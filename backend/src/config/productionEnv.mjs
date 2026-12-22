// Extra startup checks for production only. Called from index.mjs.
const REQUIRED = [
  "MYSQL_HOST",
  "MYSQL_PORT",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
  "MYSQL_DATABASE",
  "JWT_SECRET",
  "CORS_ORIGINS",
];

export const assertProductionEnv = (env = process.env) => {
  if (env.NODE_ENV !== "production") return;

  // Only variable names are printed, never values.
  const problems = REQUIRED.filter((name) => !env[name]?.trim()).map(
    (name) => `${name} wajib diisi`,
  );
  if (env.COOKIE_SECURE?.trim().toLowerCase() !== "true") {
    problems.push("COOKIE_SECURE harus true");
  }
  if (problems.length > 0) {
    throw new Error(`Konfigurasi produksi tidak valid: ${problems.join("; ")}.`);
  }
};
