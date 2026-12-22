-- 011: comments on posts. One reply level: parent_comment_id points to a
-- top-level comment of the same post (the app enforces this rule).

CREATE TABLE IF NOT EXISTS post_comments (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id           INT UNSIGNED NOT NULL,
  user_id           INT UNSIGNED NOT NULL,
  parent_comment_id INT UNSIGNED NULL,
  content           VARCHAR(500) NOT NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_post_comments_post (post_id, parent_comment_id, created_at, id),
  INDEX idx_post_comments_parent (parent_comment_id, created_at, id),
  INDEX idx_post_comments_user (user_id),
  CONSTRAINT fk_post_comments_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_post_comments_user
    FOREIGN KEY (user_id) REFERENCES users (us_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_post_comments_parent
    FOREIGN KEY (parent_comment_id) REFERENCES post_comments (id)
    ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci /*T![auto_id_cache] AUTO_ID_CACHE 1 */;