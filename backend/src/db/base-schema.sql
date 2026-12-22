-- Base tables, applied by migrate.mjs only when the users table is missing.
-- Everything else comes from migrations/. No CREATE DATABASE, DROP, or procedures.
CREATE TABLE IF NOT EXISTS users (
  us_id         INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
  us_name       VARCHAR(50)   NOT NULL UNIQUE,
  us_email      VARCHAR(100)  NOT NULL UNIQUE,
  us_password   VARCHAR(255)  NOT NULL,
  us_created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
