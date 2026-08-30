export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
  created_at: string;
  updated_at: string;
}

export interface Stats {
  totalProducts: number;
  totalUnits: number;
  inventoryValue: number;
  categories: number;
}

export type ProductDraft = Pick<Product, "sku" | "name" | "category" | "quantity" | "price">;

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.error ?? (body.errors ? body.errors.join(", ") : message);
    } catch {
      /* ignore parse errors */
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  listProducts: () => fetch("/api/products").then((r) => handle<Product[]>(r)),
  getStats: () => fetch("/api/stats").then((r) => handle<Stats>(r)),
  createProduct: (draft: ProductDraft) =>
    fetch("/api/products", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(draft),
    }).then((r) => handle<Product>(r)),
  updateProduct: (id: number, patch: Partial<ProductDraft>) =>
    fetch(`/api/products/${id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    }).then((r) => handle<Product>(r)),
  deleteProduct: (id: number) =>
    fetch(`/api/products/${id}`, { method: "DELETE" }).then((r) => handle<void>(r)),
};
