import mysql from "mysql2/promise";
import "./env.mjs"; // loads .env and validates the basics first
import { buildDbOptions, buildPoolOptions } from "./dbOptions.mjs";

const db = mysql.createPool({
  ...buildDbOptions(),
  ...buildPoolOptions(),
  decimalNumbers: true, // DECIMAL columns (user_anime.score) come back as number, not "8.0"
});

export default db;
