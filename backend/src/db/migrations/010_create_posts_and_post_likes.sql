-- 010: community posts (plain text, optional anime link) and post likes.
-- Author privacy is enforced by the app queries, not by the schema.

CREATE TABLE IF NOT EXISTS posts (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  anime_id   INT UNSIGNED NULL,
  content    VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_posts_created (created_at, id),
  INDEX idx_posts_user_created (user_id, created_at, id),
  INDEX idx_posts_anime (anime_id),
  CONSTRAINT fk_posts_user
    FOREIGN KEY (user_id) REFERENCES users (us_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_posts_anime
    FOREIGN KEY (anime_id) REFERENCES anime_catalog (id)
    ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci /*T![auto_id_cache] AUTO_ID_CACHE 1 */;

CREATE TABLE IF NOT EXISTS post_likes (
  us_id      INT UNSIGNED NOT NULL,
  post_id    INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (us_id, post_id),
  INDEX idx_post_likes_post (post_id),
  CONSTRAINT fk_post_likes_user
    FOREIGN KEY (us_id) REFERENCES users (us_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_post_likes_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;