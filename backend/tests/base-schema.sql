-- Base tables for the TEST database only. Copied from project_akhir_blk.sql.
-- No CREATE DATABASE, USE, DELIMITER, or procedures here.
-- Do not put semicolons inside comments.

CREATE TABLE IF NOT EXISTS users (
    us_id         INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    us_name       VARCHAR(50)   NOT NULL UNIQUE,
    us_email      VARCHAR(100)  NOT NULL UNIQUE,
    us_password   VARCHAR(255)  NOT NULL,
    us_created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;
