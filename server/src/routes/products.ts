import { Router, type Request, type Response } from "express";
import { db } from "../db";

export const productsRouter = Router();

export interface ProductRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
  created_at: string;
  updated_at: string;
}

interface ProductInput {
  sku?: unknown;
  name?: unknown;
  category?: unknown;
  quantity?: unknown;
  price?: unknown;
}

function validate(body: ProductInput, partial = false): { errors: string[]; value: Partial<ProductRow> } {
  const errors: string[] = [];
  const value: Partial<ProductRow> = {};

  const requireField = (present: boolean) => present || !partial;

  if (body.sku !== undefined) {
    if (typeof body.sku !== "string" || body.sku.trim() === "") errors.push("sku must be a non-empty string");
    else value.sku = body.sku.trim();
  } else if (requireField(false)) {
    errors.push("sku is required");
  }

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim() === "") errors.push("name must be a non-empty string");
    else value.name = body.name.trim();
  } else if (requireField(false)) {
    errors.push("name is required");
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || body.category.trim() === "") errors.push("category must be a non-empty string");
    else value.category = body.category.trim();
  }

  if (body.quantity !== undefined) {
    const q = Number(body.quantity);
    if (!Number.isInteger(q) || q < 0) errors.push("quantity must be a non-negative integer");
    else value.quantity = q;
  }

  if (body.price !== undefined) {
    const p = Number(body.price);
    if (!Number.isInteger(p) || p < 0) errors.push("price must be a non-negative integer (cents)");
    else value.price = p;
  }

  return { errors, value };
}

productsRouter.get("/", (_req: Request, res: Response) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY id ASC").all() as ProductRow[];
  res.json(rows);
});

productsRouter.get("/:id", (req: Request, res: Response) => {
  const row = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id) as ProductRow | undefined;
  if (!row) return res.status(404).json({ error: "Product not found" });
  res.json(row);
});

productsRouter.post("/", (req: Request, res: Response) => {
  const { errors, value } = validate(req.body ?? {});
  if (errors.length) return res.status(400).json({ errors });

  try {
    const info = db
      .prepare(
        "INSERT INTO products (sku, name, category, quantity, price) VALUES (?, ?, ?, ?, ?)"
      )
      .run(value.sku, value.name, value.category ?? "General", value.quantity ?? 0, value.price ?? 0);
    const created = db.prepare("SELECT * FROM products WHERE id = ?").get(info.lastInsertRowid) as ProductRow;
    res.status(201).json(created);
  } catch (err) {
    if (err instanceof Error && /UNIQUE/.test(err.message)) {
      return res.status(409).json({ error: `SKU '${String(value.sku)}' already exists` });
    }
    throw err;
  }
});

productsRouter.put("/:id", (req: Request, res: Response) => {
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id) as ProductRow | undefined;
  if (!existing) return res.status(404).json({ error: "Product not found" });

  const { errors, value } = validate(req.body ?? {}, true);
  if (errors.length) return res.status(400).json({ errors });

  const merged = { ...existing, ...value };
  try {
    db.prepare(
      "UPDATE products SET sku = ?, name = ?, category = ?, quantity = ?, price = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(merged.sku, merged.name, merged.category, merged.quantity, merged.price, existing.id);
    const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(existing.id) as ProductRow;
    res.json(updated);
  } catch (err) {
    if (err instanceof Error && /UNIQUE/.test(err.message)) {
      return res.status(409).json({ error: `SKU '${String(merged.sku)}' already exists` });
    }
    throw err;
  }
});

productsRouter.delete("/:id", (req: Request, res: Response) => {
  const info = db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Product not found" });
  res.status(204).send();
});
