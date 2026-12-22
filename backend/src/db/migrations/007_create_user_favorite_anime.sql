-- 007: favorite anime per user (max 10, enforced by the app).
-- The key is anime_catalog.id, so favorites are independent from user_anime.

CREATE TABLE IF NOT EXISTS user_favorite_anime (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  us_id      INT UNSIGNED NOT NULL,
  anime_id   INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_favorite_anime (us_id, anime_id),
  INDEX idx_favorite_anime_catalog (anime_id),
  CONSTRAINT fk_favorite_anime_user
    FOREIGN KEY (us_id) REFERENCES users (us_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_favorite_anime_catalog
    FOREIGN KEY (anime_id) REFERENCES anime_catalog (id)
    ON DELETE CASCADE
) ENGINE = InnoDB /*T![auto_id_cache] AUTO_ID_CACHE 1 */;