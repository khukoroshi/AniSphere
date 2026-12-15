-- ============================================================
-- DATABASE
-- For FRESH INSTALL only. For schema changes, add a new file in
-- src/db/migrations/ and run: pnpm migrate
-- Fresh install order: run this file first, then pnpm migrate.
-- This file creates only users and sp_insert_user. All other tables come from migrations.
-- ============================================================

CREATE DATABASE IF NOT EXISTS AniWatchList;
USE AniWatchList;

-- ============================================================
-- TABLE: users
-- Menyimpan data akun pengguna
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
    us_id         INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    us_name       VARCHAR(50)   NOT NULL UNIQUE,
    us_email      VARCHAR(100)  NOT NULL UNIQUE,
    us_password   VARCHAR(255)  NOT NULL,
    us_created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- ============================================================
-- STORED PROCEDURES
-- ============================================================

DELIMITER //

-- ------------------------------------------------------------
-- sp_insert_user
-- Menambahkan user baru dan mengembalikan data user.
-- ------------------------------------------------------------

DROP PROCEDURE IF EXISTS sp_insert_user//

CREATE PROCEDURE sp_insert_user (
    IN p_us_name     VARCHAR(50),
    IN p_us_email    VARCHAR(100),
    IN p_us_password VARCHAR(255)
)
BEGIN
    INSERT INTO users (us_name, us_email, us_password)
    VALUES (p_us_name, p_us_email, p_us_password);

    SELECT us_id, us_name, us_email, us_created_at
    FROM users
    WHERE us_id = LAST_INSERT_ID();
END//

DELIMITER ;


-- ============================================================
-- TEST / DEVELOPMENT
-- ============================================================

-- SELECT * FROM users;