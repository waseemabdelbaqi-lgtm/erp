# ERP

A minimal but functional **ERP** (Enterprise Resource Planning) starter focused on an
**Inventory / Products** module. It is a TypeScript monorepo with a REST API backend and a
modern React web UI.

## Stack

| Layer    | Technology                                         |
| -------- | -------------------------------------------------- |
| Backend  | Node.js, Express, TypeScript, better-sqlite3 (SQLite) |
| Frontend | React 18, Vite, TypeScript                          |
| Tooling  | npm workspaces, ESLint, `node:test`                 |

The database is a local SQLite file (`server/data/erp.db`), created and seeded automatically
on first run — no external database service is required for development.

## Project layout

```
.
├── server/          # Express + SQLite REST API (@erp/server)
│   └── src/
│       ├── index.ts        # app + /api/health, /api/stats
│       ├── db.ts           # SQLite connection, schema, seed data
│       └── routes/products.ts   # Products CRUD
├── client/          # Vite + React UI (@erp/client)
│   └── src/
│       ├── App.tsx         # inventory dashboard
│       └── api.ts          # typed API client
└── package.json     # npm workspaces + top-level scripts
```

## Getting started

```bash
npm install        # install all workspace dependencies
npm run dev         # start API (:3001) and web UI (:5173) together
```

Then open <http://localhost:5173>. The Vite dev server proxies `/api/*` to the backend.

### Individual services

```bash
npm run dev:server   # API only, http://localhost:3001
npm run dev:client   # UI only, http://localhost:5173
```

## Common commands

```bash
npm run build        # type-check + build server and client
npm run typecheck    # type-check both workspaces
npm run lint         # lint both workspaces
npm test             # run backend API tests
```

## API

Base URL: `http://localhost:3001`

| Method | Path                 | Description                     |
| ------ | -------------------- | ------------------------------- |
| GET    | `/api/health`        | Health check + product count    |
| GET    | `/api/stats`         | Aggregate inventory stats       |
| GET    | `/api/products`      | List all products               |
| GET    | `/api/products/:id`  | Get one product                 |
| POST   | `/api/products`      | Create a product                |
| PUT    | `/api/products/:id`  | Update a product (partial)      |
| DELETE | `/api/products/:id`  | Delete a product                |

Product prices are stored as integer **cents**.

```bash
# create a product
curl -X POST http://localhost:3001/api/products \
  -H 'content-type: application/json' \
  -d '{"sku":"WGT-003","name":"Deluxe Widget","category":"Widgets","quantity":10,"price":4999}'
```

## Configuration

| Variable        | Default                | Used by |
| --------------- | ---------------------- | ------- |
| `PORT`          | `3001`                 | server  |
| `HOST`          | `0.0.0.0`              | server  |
| `DATABASE_PATH` | `server/data/erp.db`   | server  |
| `VITE_API_TARGET` | `http://localhost:3001` | client dev proxy |
