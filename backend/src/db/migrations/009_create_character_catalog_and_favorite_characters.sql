-- 009: shared character catalog (metadata comes from AniList, filled by the
-- server) and favorite characters per user (max 20, enforced by the app).
-- The key is character_catalog.id, same idea as 007 for anime.

CREATE TABLE IF NOT EXISTS character_catalog (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  external_id INT UNSIGNED NOT NULL,
  name_full   VARCHAR(255) NOT NULL,
  name_native VARCHAR(255) NULL,
  image_url   VARCHAR(500) NULL,
  synced_at   TIMESTAMP NULL DEFAULT NULL,
  UNIQUE KEY unique_character_external_id (external_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS user_favorite_characters (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  us_id        INT UNSIGNED NOT NULL,
  character_id INT UNSIGNED NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_favorite_character (us_id, character_id),
  INDEX idx_favorite_character_catalog (character_id),
  CONSTRAINT fk_favorite_character_user
    FOREIGN KEY (us_id) REFERENCES users (us_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_favorite_character_catalog
    FOREIGN KEY (character_id) REFERENCES character_catalog (id)
    ON DELETE CASCADE
) ENGINE = InnoDB /*T![auto_id_cache] AUTO_ID_CACHE 1 */;