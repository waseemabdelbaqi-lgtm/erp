import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Express } from "express";

let server: Server;
let base: string;

before(async () => {
  // Use an isolated throwaway database for the test run.
  const tmpDb = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "erp-test-")), "test.db");
  process.env.DATABASE_PATH = tmpDb;
  process.env.NODE_ENV = "test";

  // Import after DATABASE_PATH is set so the db module picks it up.
  const { app } = (await import("./index")) as { app: Express };

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address() as AddressInfo;
      base = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(() => {
  server.close();
});

test("health endpoint reports ok", async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, "ok");
});

test("full product lifecycle: create, read, update, delete", async () => {
  // Create
  const createRes = await fetch(`${base}/api/products`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sku: "TEST-1", name: "Test Item", category: "QA", quantity: 5, price: 1000 }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.sku, "TEST-1");
  assert.ok(created.id > 0);

  // Read
  const getRes = await fetch(`${base}/api/products/${created.id}`);
  assert.equal(getRes.status, 200);

  // Update
  const updateRes = await fetch(`${base}/api/products/${created.id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ quantity: 42 }),
  });
  assert.equal(updateRes.status, 200);
  const updated = await updateRes.json();
  assert.equal(updated.quantity, 42);
  assert.equal(updated.sku, "TEST-1");

  // Delete
  const delRes = await fetch(`${base}/api/products/${created.id}`, { method: "DELETE" });
  assert.equal(delRes.status, 204);

  const missing = await fetch(`${base}/api/products/${created.id}`);
  assert.equal(missing.status, 404);
});

test("duplicate SKU is rejected with 409", async () => {
  await fetch(`${base}/api/products`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sku: "DUP-1", name: "First" }),
  });
  const res = await fetch(`${base}/api/products`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sku: "DUP-1", name: "Second" }),
  });
  assert.equal(res.status, 409);
});

test("invalid payload is rejected with 400", async () => {
  const res = await fetch(`${base}/api/products`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "No SKU" }),
  });
  assert.equal(res.status, 400);
});
