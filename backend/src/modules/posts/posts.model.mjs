import db from "../../config/db.mjs";

// LIMIT/OFFSET are inserted into the SQL text (not as `?`) because MySQL 8
// prepared statements reject numeric LIMIT parameters in some versions.
// They are always integers checked here, never user text.
const toSqlInt = (value) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error("Invalid pagination value");
  }
  return value;
};
const pageSql = ({ limit, offset }) =>
  `LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`;

// The first three `?` are the viewer id: liked_by_me, then comments_count (x2).
const SELECT_POST = `
  SELECT p.id, p.user_id, p.content, p.created_at,
         u.us_name, up.display_name, up.accent, up.avatar_url,
         c.external_id AS anime_external_id,
         c.title AS anime_title,
         c.cover_image AS anime_cover,
         c.anim_type AS anime_type,
         (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS likes_count,
         EXISTS(
           SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.us_id = ?
         ) AS liked_by_me,
         (SELECT COUNT(*)
            FROM post_comments pcm
            LEFT JOIN user_profiles pcp ON pcp.user_id = pcm.user_id
            LEFT JOIN post_comments par ON par.id = pcm.parent_comment_id
            LEFT JOIN user_profiles parp ON parp.user_id = par.user_id
           WHERE pcm.post_id = p.id
             AND (pcm.user_id = ? OR COALESCE(pcp.is_private, FALSE) = FALSE)
             AND (pcm.parent_comment_id IS NULL
                  OR par.user_id = ?
                  OR COALESCE(parp.is_private, FALSE) = FALSE)
         ) AS comments_count
  FROM posts p
  JOIN users u ON u.us_id = p.user_id
  LEFT JOIN user_profiles up ON up.user_id = p.user_id
  LEFT JOIN anime_catalog c ON c.id = p.anime_id`;

const selectParams = (v) => [v, v, v];

// THE visibility rule for posts: public author (or no profile row yet),
// or the viewer is the author. Contains one `?` (viewer id).
const VISIBLE = "(p.user_id = ? OR COALESCE(up.is_private, FALSE) = FALSE)";
const ORDER = "ORDER BY p.created_at DESC, p.id DESC";

// null viewer = anonymous: comparisons with NULL are never true.
const viewer = (viewerId) => viewerId ?? null;

const Post = {
  create: async ({ userId, animeId, content }) => {
    const [result] = await db.execute(
      "INSERT INTO posts (user_id, anime_id, content) VALUES (?, ?, ?)",
      [userId, animeId, content],
    );
    return result.insertId;
  },

  // Returns the row only if the viewer is allowed to see it.
  findVisibleById: async (postId, viewerId) => {
    const v = viewer(viewerId);
    const [rows] = await db.execute(
      `${SELECT_POST} WHERE p.id = ? AND ${VISIBLE}`,
      [...selectParams(v), postId, v],
    );
    return rows[0] ?? null;
  },

  // Light check for other modules: only id and author, same visibility rule.
  findVisibleRef: async (postId, viewerId) => {
    const [rows] = await db.execute(
      `SELECT p.id, p.user_id
       FROM posts p
       LEFT JOIN user_profiles up ON up.user_id = p.user_id
       WHERE p.id = ? AND ${VISIBLE}`,
      [postId, viewer(viewerId)],
    );
    return rows[0] ?? null;
  },

  remove: async (postId, userId) => {
    await db.execute("DELETE FROM posts WHERE id = ? AND user_id = ?", [
      postId,
      userId,
    ]);
  },

  listPublic: async (viewerId, page) => {
    const v = viewer(viewerId);
    const [rows] = await db.execute(
      `${SELECT_POST} WHERE ${VISIBLE} ${ORDER} ${pageSql(page)}`,
      [...selectParams(v), v],
    );
    return rows;
  },

  // Posts of people the viewer follows, plus the viewer's own.
  listFollowing: async (viewerId, page) => {
    const [rows] = await db.execute(
      `${SELECT_POST}
       WHERE ${VISIBLE}
         AND (p.user_id = ?
              OR p.user_id IN (
                SELECT following_id FROM follows WHERE follower_id = ?
              ))
       ${ORDER} ${pageSql(page)}`,
      [...selectParams(viewerId), viewerId, viewerId, viewerId],
    );
    return rows;
  },

  // The caller already checked that the viewer may see this author.
  listByAuthor: async (authorId, viewerId, page) => {
    const [rows] = await db.execute(
      `${SELECT_POST} WHERE p.user_id = ? ${ORDER} ${pageSql(page)}`,
      [...selectParams(viewer(viewerId)), authorId],
    );
    return rows;
  },

  // Idempotent: a duplicate (also from parallel requests) changes nothing.
  addLike: async (userId, postId) => {
    await db.execute(
      `INSERT INTO post_likes (us_id, post_id) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE us_id = us_id`,
      [userId, postId],
    );
  },

  removeLike: async (userId, postId) => {
    await db.execute("DELETE FROM post_likes WHERE us_id = ? AND post_id = ?", [
      userId,
      postId,
    ]);
  },

  countLikes: async (postId) => {
    const [[row]] = await db.execute(
      "SELECT COUNT(*) AS total FROM post_likes WHERE post_id = ?",
      [postId],
    );
    return Number(row.total);
  },
};

export default Post;
