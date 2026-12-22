import db from "../../config/db.mjs";

const Favorite = {
  // Favorite check by AniList id (joins the catalog).
  isFavorite: async (userId, externalId) => {
    const [rows] = await db.execute(
      `SELECT f.id
       FROM user_favorite_anime f
       JOIN anime_catalog c ON c.id = f.anime_id
       WHERE f.us_id = ? AND c.external_id = ? AND c.source = 'anilist'
       LIMIT 1`,
      [userId, externalId],
    );
    return rows.length > 0;
  },

  count: async (userId) => {
    const [[row]] = await db.execute(
      "SELECT COUNT(*) AS total FROM user_favorite_anime WHERE us_id = ?",
      [userId],
    );
    return Number(row.total);
  },

  // Newest first. id breaks ties inside the same second.
  listByUser: async (userId) => {
    const [rows] = await db.execute(
      `SELECT c.external_id, c.title, c.cover_image, c.anim_type,
              c.total_episodes, f.created_at
       FROM user_favorite_anime f
       JOIN anime_catalog c ON c.id = f.anime_id
       WHERE f.us_id = ?
       ORDER BY f.created_at DESC, f.id DESC`,
      [userId],
    );
    return rows;
  },

  // Idempotent: removing a non-favorite deletes nothing.
  remove: async (userId, externalId) => {
    await db.execute(
      `DELETE FROM user_favorite_anime
       WHERE us_id = ?
         AND anime_id IN (
           SELECT id FROM anime_catalog
           WHERE external_id = ? AND source = 'anilist'
         )`,
      [userId, externalId],
    );
  },

  // Returns "added" | "exists" | "limit".
  // The user row is locked, so parallel requests of ONE user run one by one.
  // Only queries on `conn` inside the transaction, never on the pool.
  addWithLimit: async (userId, animeId, max) => {
    const conn = await db.getConnection();
    try {
      await conn.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
      await conn.beginTransaction();
      await conn.execute("SELECT us_id FROM users WHERE us_id = ? FOR UPDATE", [
        userId,
      ]);

      const [existing] = await conn.execute(
        "SELECT 1 FROM user_favorite_anime WHERE us_id = ? AND anime_id = ? LIMIT 1",
        [userId, animeId],
      );
      if (existing.length > 0) {
        await conn.commit();
        return "exists";
      }

      const [[row]] = await conn.execute(
        "SELECT COUNT(*) AS total FROM user_favorite_anime WHERE us_id = ?",
        [userId],
      );
      if (Number(row.total) >= max) {
        await conn.rollback();
        return "limit";
      }

      await conn.execute(
        "INSERT INTO user_favorite_anime (us_id, anime_id) VALUES (?, ?)",
        [userId, animeId],
      );
      await conn.commit();
      return "added";
    } catch (error) {
      await conn.rollback().catch(() => {});
      throw error;
    } finally {
      conn.release();
    }
  },
};

export default Favorite;
