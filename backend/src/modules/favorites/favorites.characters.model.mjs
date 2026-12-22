import db from "../../config/db.mjs";

const FavoriteCharacter = {
  isFavorite: async (userId, externalId) => {
    const [rows] = await db.execute(
      `SELECT f.id
       FROM user_favorite_characters f
       JOIN character_catalog c ON c.id = f.character_id
       WHERE f.us_id = ? AND c.external_id = ?
       LIMIT 1`,
      [userId, externalId],
    );
    return rows.length > 0;
  },

  count: async (userId) => {
    const [[row]] = await db.execute(
      "SELECT COUNT(*) AS total FROM user_favorite_characters WHERE us_id = ?",
      [userId],
    );
    return Number(row.total);
  },

  // Newest first. id breaks ties inside the same second.
  listByUser: async (userId) => {
    const [rows] = await db.execute(
      `SELECT c.external_id, c.name_full, c.name_native, c.image_url,
              f.created_at
       FROM user_favorite_characters f
       JOIN character_catalog c ON c.id = f.character_id
       WHERE f.us_id = ?
       ORDER BY f.created_at DESC, f.id DESC`,
      [userId],
    );
    return rows;
  },

  // Idempotent: removing a non-favorite deletes nothing.
  remove: async (userId, externalId) => {
    await db.execute(
      `DELETE FROM user_favorite_characters
       WHERE us_id = ?
         AND character_id IN (
           SELECT id FROM character_catalog WHERE external_id = ?
         )`,
      [userId, externalId],
    );
  },

  // Returns "added" | "exists" | "limit". Same locking pattern as
  // favorites.model.mjs: the user row is locked, so parallel requests of ONE
  // user run one by one. Only queries on `conn` inside the transaction.
  addWithLimit: async (userId, characterId, max) => {
    const conn = await db.getConnection();
    try {
      await conn.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
      await conn.beginTransaction();
      await conn.execute("SELECT us_id FROM users WHERE us_id = ? FOR UPDATE", [
        userId,
      ]);

      const [existing] = await conn.execute(
        "SELECT 1 FROM user_favorite_characters WHERE us_id = ? AND character_id = ? LIMIT 1",
        [userId, characterId],
      );
      if (existing.length > 0) {
        await conn.commit();
        return "exists";
      }

      const [[row]] = await conn.execute(
        "SELECT COUNT(*) AS total FROM user_favorite_characters WHERE us_id = ?",
        [userId],
      );
      if (Number(row.total) >= max) {
        await conn.rollback();
        return "limit";
      }

      await conn.execute(
        "INSERT INTO user_favorite_characters (us_id, character_id) VALUES (?, ?)",
        [userId, characterId],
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

export default FavoriteCharacter;
