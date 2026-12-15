import { afterAll, describe, expect, it } from "vitest";
import db from "../src/config/db.mjs";
import { createConnectionFromEnv, runMigrations } from "../src/db/migrate.mjs";
import { assertSafeDatabaseName } from "./support/env.mjs";

const tableExists = async (name) => {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [name],
  );
  return rows.length === 1;
};

const procedureExists = async (name) => {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.ROUTINES
     WHERE ROUTINE_SCHEMA = DATABASE()
       AND ROUTINE_TYPE = 'PROCEDURE' AND ROUTINE_NAME = ?`,
    [name],
  );
  return rows.length === 1;
};

const expectRetiredState = async () => {
  expect(await tableExists("animes")).toBe(false);
  expect(await procedureExists("sp_insert_anime")).toBe(false);
  expect(await procedureExists("sp_update_anime")).toBe(false);
  expect(await procedureExists("sp_insert_user")).toBe(true);
};

const rewatchesColumn = async () => {
  const [rows] = await db.query(
    `SELECT COLUMN_TYPE AS columnType, IS_NULLABLE AS isNullable,
            COLUMN_DEFAULT AS columnDefault
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_anime' AND COLUMN_NAME = 'rewatches'`,
  );
  return rows;
};

const expectRewatchesColumn = async () => {
  const rows = await rewatchesColumn();
  expect(rows).toHaveLength(1);
  expect(rows[0].columnType).toMatch(/^int(\(\d+\))? unsigned$/);
  expect(rows[0].isNullable).toBe("NO");
  expect(String(rows[0].columnDefault)).toBe("0");
};

const accentColumn = async () => {
  const [rows] = await db.query(
    `SELECT COLUMN_TYPE AS columnType, IS_NULLABLE AS isNullable,
            COLUMN_DEFAULT AS columnDefault
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'accent'`,
  );
  return rows;
};

const expectAccentColumn = async () => {
  const rows = await accentColumn();
  expect(rows).toHaveLength(1);
  expect(rows[0].columnType).toBe("varchar(20)");
  expect(rows[0].isNullable).toBe("NO");
  expect(String(rows[0].columnDefault)).toBe("default");
};

describe("migrations 001, 002, 004 (no legacy animes table)", () => {
  let connection;

  afterAll(async () => {
    if (connection) await connection.end();
  });

  it("leaves no animes table and only sp_insert_user", async () => {
    await expectRetiredState();
  });

  it("running migrations again does not error or change state", async () => {
    connection = await createConnectionFromEnv();
    const [[{ name }]] = await connection.query("SELECT DATABASE() AS name");
    assertSafeDatabaseName(name);

    await expect(
      runMigrations(connection, { log: () => {} }),
    ).resolves.not.toThrow();
    await expectRetiredState();
  });

  it("files 001, 002, and 004 are idempotent when forced to run again", async () => {
    connection ??= await createConnectionFromEnv();
    const [[{ name }]] = await connection.query("SELECT DATABASE() AS name");
    assertSafeDatabaseName(name);

    await connection.query(
      `DELETE FROM schema_migrations
       WHERE filename LIKE '001_%' OR filename LIKE '002_%' OR filename LIKE '004_%'`,
    );
    await expect(
      runMigrations(connection, { log: () => {} }),
    ).resolves.not.toThrow();
    await expectRetiredState();
  });
});

describe("migration 006 (user_anime.rewatches)", () => {
  let connection;

  afterAll(async () => {
    if (connection) await connection.end();
  });

  it("adds rewatches as INT UNSIGNED NOT NULL DEFAULT 0", async () => {
    await expectRewatchesColumn();
  });

  it("running migrations again does not error or change state", async () => {
    connection = await createConnectionFromEnv();
    const [[{ name }]] = await connection.query("SELECT DATABASE() AS name");
    assertSafeDatabaseName(name);

    await expect(
      runMigrations(connection, { log: () => {} }),
    ).resolves.not.toThrow();
    await expectRewatchesColumn();
  });

  it("file 006 itself is idempotent when forced to run again", async () => {
    connection ??= await createConnectionFromEnv();
    const [[{ name }]] = await connection.query("SELECT DATABASE() AS name");
    assertSafeDatabaseName(name);

    await connection.query(
      "DELETE FROM schema_migrations WHERE filename LIKE '006_%'",
    );
    await expect(
      runMigrations(connection, { log: () => {} }),
    ).resolves.not.toThrow();
    await expectRewatchesColumn();
  });
});

describe("migration 008 (user_profiles.accent)", () => {
  let connection;

  afterAll(async () => {
    if (connection) await connection.end();
  });

  it("adds accent as VARCHAR(20) NOT NULL DEFAULT 'default'", async () => {
    await expectAccentColumn();
  });

  it("running migrations again does not error or change state", async () => {
    connection = await createConnectionFromEnv();
    const [[{ name }]] = await connection.query("SELECT DATABASE() AS name");
    assertSafeDatabaseName(name);

    await expect(
      runMigrations(connection, { log: () => {} }),
    ).resolves.not.toThrow();
    await expectAccentColumn();
  });

  it("file 008 itself is idempotent when forced to run again", async () => {
    connection ??= await createConnectionFromEnv();
    const [[{ name }]] = await connection.query("SELECT DATABASE() AS name");
    assertSafeDatabaseName(name);

    await connection.query(
      "DELETE FROM schema_migrations WHERE filename LIKE '008_%'",
    );
    await expect(
      runMigrations(connection, { log: () => {} }),
    ).resolves.not.toThrow();
    await expectAccentColumn();
  });
});
