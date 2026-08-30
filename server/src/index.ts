import express from "express";
import cors from "cors";
import { seedIfEmpty, db } from "./db";
import { productsRouter } from "./routes/products";

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? "0.0.0.0";

seedIfEmpty();

export const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM products").get() as { count: number };
  res.json({ status: "ok", products: count, uptime: process.uptime() });
});

app.get("/api/stats", (_req, res) => {
  const stats = db
    .prepare(
      `SELECT
         COUNT(*)                              AS totalProducts,
         COALESCE(SUM(quantity), 0)            AS totalUnits,
         COALESCE(SUM(quantity * price), 0)    AS inventoryValue,
         COUNT(DISTINCT category)              AS categories
       FROM products`
    )
    .get();
  res.json(stats);
});

app.use("/api/products", productsRouter);

// Only start listening when run directly (not when imported by tests).
if (require.main === module) {
  app.listen(PORT, HOST, () => {
    // eslint-disable-next-line no-console
    console.log(`ERP API listening on http://${HOST}:${PORT}`);
  });
}
