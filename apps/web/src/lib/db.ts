import { createDb, type Database } from "@signaturekit/db";
import { env } from "./env";

let _db: Database | null = null;

export function db(): Database {
  if (_db) return _db;
  _db = createDb(env().DATABASE_URL);
  return _db;
}
