"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Search, Pencil, Trash2, Package, RefreshCw } from "lucide-react";
import { getStatusColor } from "@/lib/utils";
import { formatINR } from "@/lib/units";
import { UNIT_SHORT, UNIT_LABELS, paiseToInr } from "@/lib/units";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  category: string | null;
  baseUnit: string;
  basePrice: string;
  stockQuantity: string;
  isActive: boolean;
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 300);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Archive product "${name}"? It will no longer be visible to sellers.`)) return;
    setDeleting(id);
    try {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your product catalog</p>
        </div>
        <Link href="/admin/products/new" id="add-product-btn" className="btn-primary">
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      {/* Search */}
      <div className="glass-card rounded-xl p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, SKU, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
            id="product-search"
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left">Product</th>
                <th className="text-left">Category</th>
                <th className="text-left">Base Unit</th>
                <th className="text-right">Price / Unit</th>
                <th className="text-right">Stock</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <Package className="w-8 h-8 mx-auto text-muted-foreground mb-2 opacity-50" />
                    <p className="text-muted-foreground text-sm">No products found</p>
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="font-medium">{p.name}</div>
                      {p.sku && <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>}
                    </td>
                    <td>
                      {p.category ? (
                        <span className="text-xs px-2 py-1 rounded-full bg-secondary border border-border">
                          {p.category}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td>
                      <span className="font-mono text-sm text-primary">{p.baseUnit}</span>
                    </td>
                    <td className="text-right font-mono text-sm">
                      {formatINR(parseFloat(p.basePrice))}/{p.baseUnit}
                    </td>
                    <td className="text-right font-mono text-sm">
                      {parseFloat(p.stockQuantity).toLocaleString("en-IN")} {p.baseUnit}
                    </td>
                    <td>
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="p-2 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          disabled={deleting === p.id}
                          className="p-2 rounded-lg hover:bg-red-400/10 text-muted-foreground hover:text-red-400 transition-colors"
                          title="Archive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && (
          <div className="px-6 py-3 border-t border-border/50 text-xs text-muted-foreground">
            {products.length} product{products.length !== 1 ? "s" : ""} shown
          </div>
        )}
      </div>
    </div>
  );
}
