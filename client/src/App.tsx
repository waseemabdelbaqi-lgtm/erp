import { useEffect, useMemo, useState } from "react";
import { api, type Product, type ProductDraft, type Stats } from "./api";

const EMPTY_DRAFT: ProductDraft = { sku: "", name: "", category: "General", quantity: 0, price: 0 };

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  async function refresh() {
    const [list, s] = await Promise.all([api.listProducts(), api.getStats()]);
    setProducts(list);
    setStats(s);
  }

  useEffect(() => {
    refresh()
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, query]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editingId != null) {
        await api.updateProduct(editingId, draft);
      } else {
        await api.createProduct(draft);
      }
      setDraft(EMPTY_DRAFT);
      setEditingId(null);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setDraft({
      sku: product.sku,
      name: product.name,
      category: product.category,
      quantity: product.quantity,
      price: product.price,
    });
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setError(null);
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await api.deleteProduct(id);
      if (editingId === id) cancelEdit();
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">⬢</span>
          <div>
            <h1>ERP</h1>
            <p>Inventory &amp; Products</p>
          </div>
        </div>
      </header>

      <section className="stats">
        <StatCard label="Products" value={stats ? String(stats.totalProducts) : "—"} />
        <StatCard label="Units in stock" value={stats ? stats.totalUnits.toLocaleString() : "—"} />
        <StatCard label="Inventory value" value={stats ? formatMoney(stats.inventoryValue) : "—"} />
        <StatCard label="Categories" value={stats ? String(stats.categories) : "—"} />
      </section>

      <main className="grid">
        <section className="card">
          <div className="card-head">
            <h2>Products</h2>
            <input
              className="search"
              placeholder="Search by name, SKU, category…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="muted">Loading…</p>
          ) : filtered.length === 0 ? (
            <p className="muted">No products found.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th className="num">Qty</th>
                  <th className="num">Price</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className={editingId === p.id ? "editing" : ""}>
                    <td className="mono">{p.sku}</td>
                    <td>{p.name}</td>
                    <td>
                      <span className="tag">{p.category}</span>
                    </td>
                    <td className="num">{p.quantity}</td>
                    <td className="num">{formatMoney(p.price)}</td>
                    <td className="actions">
                      <button className="link" onClick={() => startEdit(p)}>
                        Edit
                      </button>
                      <button className="link danger" onClick={() => handleDelete(p.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card form-card">
          <h2>{editingId != null ? "Edit product" : "Add product"}</h2>
          {error && <div className="error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <label>
              SKU
              <input
                required
                value={draft.sku}
                onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                placeholder="WGT-003"
              />
            </label>
            <label>
              Name
              <input
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Deluxe Widget"
              />
            </label>
            <label>
              Category
              <input
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                placeholder="Widgets"
              />
            </label>
            <div className="row">
              <label>
                Quantity
                <input
                  type="number"
                  min={0}
                  value={draft.quantity}
                  onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })}
                />
              </label>
              <label>
                Price (cents)
                <input
                  type="number"
                  min={0}
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="primary">
                {editingId != null ? "Save changes" : "Add product"}
              </button>
              {editingId != null && (
                <button type="button" className="ghost" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
