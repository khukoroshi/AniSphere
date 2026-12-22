import db from "../../config/db.mjs";

// LIMIT/OFFSET go into the SQL text (same reason as posts.model).
// They are always integers checked here, never user text.
const toSqlInt = (value) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error("Invalid pagination value");
  }
  return value;
};
const pageSql = ({ limit, offset }) =>
  `LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`;

const SELECT_COMMENT = `
  SELECT c.id, c.post_id, c.user_id, c.parent_comment_id, c.content,
        c.created_at, u.us_name, up.display_name, up.accent, up.avatar_url
  FROM post_comments c
  JOIN users u ON u.us_id = c.user_id
  LEFT JOIN user_profiles up ON up.user_id = c.user_id`;

// Visibility of ONE comment: public author (or no profile row yet),
// or the viewer is the author. Contains one `?` (viewer id).
const VISIBLE = "(c.user_id = ? OR COALESCE(up.is_private, FALSE) = FALSE)";
const ORDER = "ORDER BY c.created_at ASC, c.id ASC";

// null viewer = anonymous: comparisons with NULL are never true.
const viewer = (viewerId) => viewerId ?? null;

const Comment = {
  // A reply is visible only if its parent is visible too.
  findVisibleById: async (commentId, viewerId) => {
    const v = viewer(viewerId);
    const [rows] = await db.execute(
      `${SELECT_COMMENT}
       LEFT JOIN post_comments pc ON pc.id = c.parent_comment_id
       LEFT JOIN user_profiles pp ON pp.user_id = pc.user_id
       WHERE c.id = ?
         AND ${VISIBLE}
         AND (c.parent_comment_id IS NULL
              OR pc.user_id = ?
              OR COALESCE(pp.is_private, FALSE) = FALSE)`,
      [commentId, v, v],
    );
    return rows[0] ?? null;
  },

  listTopLevel: async (postId, viewerId, page) => {
    const [rows] = await db.execute(
      `${SELECT_COMMENT}
       WHERE c.post_id = ? AND c.parent_comment_id IS NULL AND ${VISIBLE}
       ${ORDER} ${pageSql(page)}`,
      [postId, viewer(viewerId)],
    );
    return rows;
  },

  // Only called with ids of top-level comments the viewer can already see.
  listReplies: async (parentIds, viewerId) => {
    if (parentIds.length === 0) return [];
    const marks = parentIds.map(() => "?").join(", ");
    const [rows] = await db.execute(
      `${SELECT_COMMENT}
       WHERE c.parent_comment_id IN (${marks}) AND ${VISIBLE}
       ${ORDER}`,
      [...parentIds, viewer(viewerId)],
    );
    return rows;
  },

  createTopLevel: async ({ postId, userId, content }) => {
    const [result] = await db.execute(
      "INSERT INTO post_comments (post_id, user_id, content) VALUES (?, ?, ?)",
      [postId, userId, content],
    );
    return result.insertId;
  },

  // Row lock on the parent: parallel replies to one comment run one by one,
  // so the reply limit cannot be passed.
  // Returns { id } | { full: true } | { missingParent: true }.
  createReply: async ({ postId, userId, parentId, content, maxReplies }) => {
    const connection = await db.getConnection();
    try {
      await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
      await connection.beginTransaction();
      const [parents] = await connection.execute(
        `SELECT id FROM post_comments
         WHERE id = ? AND post_id = ? AND parent_comment_id IS NULL
         FOR UPDATE`,
        [parentId, postId],
      );
      if (parents.length === 0) {
        await connection.rollback();
        return { missingParent: true };
      }
      const [[row]] = await connection.execute(
        "SELECT COUNT(*) AS total FROM post_comments WHERE parent_comment_id = ?",
        [parentId],
      );
      if (Number(row.total) >= maxReplies) {
        await connection.rollback();
        return { full: true };
      }
      const [result] = await connection.execute(
        `INSERT INTO post_comments (post_id, user_id, parent_comment_id, content)
         VALUES (?, ?, ?, ?)`,
        [postId, userId, parentId, content],
      );
      await connection.commit();
      return { id: result.insertId };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // Replies are removed by the foreign key (ON DELETE CASCADE).
  remove: async (commentId) => {
    await db.execute("DELETE FROM post_comments WHERE id = ?", [commentId]);
  },
};

export default Comment;
