import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(__dirname, "..", "data");
const DB_PATH = process.env.DATABASE_PATH ?? path.join(DATA_DIR, "erp.db");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    sku        TEXT NOT NULL UNIQUE,
    name       TEXT NOT NULL,
    category   TEXT NOT NULL DEFAULT 'General',
    quantity   INTEGER NOT NULL DEFAULT 0,
    price      INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

/**
 * Seed a few demo rows the first time the database is created so a fresh
 * environment shows meaningful data instead of an empty table.
 */
export function seedIfEmpty(): void {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM products").get() as {
    count: number;
  };
  if (count > 0) return;

  const insert = db.prepare(
    "INSERT INTO products (sku, name, category, quantity, price) VALUES (@sku, @name, @category, @quantity, @price)"
  );
  const seed = db.transaction((rows: Array<Record<string, unknown>>) => {
    for (const row of rows) insert.run(row);
  });

  seed([
    { sku: "WGT-001", name: "Standard Widget", category: "Widgets", quantity: 120, price: 1299 },
    { sku: "WGT-002", name: "Premium Widget", category: "Widgets", quantity: 45, price: 3499 },
    { sku: "BOL-010", name: "Hex Bolt (100pk)", category: "Hardware", quantity: 300, price: 899 },
    { sku: "PKG-050", name: "Shipping Box (Large)", category: "Packaging", quantity: 80, price: 249 },
  ]);
}
