"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { inrToPaise, paiseToInr } from "@/lib/units";

const BASE_UNITS = [
  { value: "g", label: "Grams (g) — weight" },
  { value: "mL", label: "Milliliters (mL) — volume" },
  { value: "unit", label: "Units (count)" },
];
const CATEGORIES = [
  "Inorganic Salts", "Organic Compounds", "Solvents", "Acids", "Bases",
  "Oxidants", "Sugars", "Adsorbents", "Lab Consumables", "Glassware",
  "Indicators", "Buffers", "Other",
];

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [form, setForm] = useState({
    name: "", sku: "", description: "", category: "",
    baseUnit: "g", basePrice: "", stockQuantity: "", isActive: true,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetch(`/api/products/${params.id}`)
      .then((r) => r.json())
      .then((data) => {
        const p = data.product;
        setForm({
          name: p.name,
          sku: p.sku || "",
          description: p.description || "",
          category: p.category || "",
          baseUnit: p.baseUnit,
          basePrice: String(paiseToInr(parseFloat(p.basePrice))),
          stockQuantity: String(parseFloat(p.stockQuantity)),
          isActive: p.isActive,
        });
      })
      .finally(() => setFetching(false));
  }, [params.id]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const priceINR = parseFloat(form.basePrice);
    if (isNaN(priceINR) || priceINR < 0) {
      setError("Price must be a non-negative number");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          basePrice: inrToPaise(priceINR),
          stockQuantity: parseFloat(form.stockQuantity) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Update failed");
      } else {
        router.push("/admin/products");
      }
    } finally {
      setLoading(false);
    }
  }

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl animate-fade-in">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin/products" className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Edit Product</h1>
          <p className="text-muted-foreground text-sm">{form.name}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-8 space-y-5">
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="edit-name">Product Name *</label>
          <input id="edit-name" name="name" type="text" value={form.name} onChange={handleChange} required className="input-field" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="edit-sku">SKU</label>
            <input id="edit-sku" name="sku" type="text" value={form.sku} onChange={handleChange} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="edit-category">Category</label>
            <select id="edit-category" name="category" value={form.category} onChange={handleChange} className="input-field">
              <option value="">Select category</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="edit-desc">Description</label>
          <textarea id="edit-desc" name="description" value={form.description} onChange={handleChange} rows={3} className="input-field resize-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="edit-unit">Base Unit *</label>
          <select id="edit-unit" name="baseUnit" value={form.baseUnit} onChange={handleChange} className="input-field" required>
            {BASE_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="edit-price">Price per {form.baseUnit} (₹) *</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
              <input id="edit-price" name="basePrice" type="number" step="0.000001" min="0" value={form.basePrice} onChange={handleChange} required className="input-field pl-8" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="edit-stock">Stock ({form.baseUnit})</label>
            <input id="edit-stock" name="stockQuantity" type="number" step="0.000001" min="0" value={form.stockQuantity} onChange={handleChange} className="input-field" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <input id="edit-active" name="isActive" type="checkbox" checked={form.isActive} onChange={handleChange} className="w-4 h-4 rounded" />
          <label htmlFor="edit-active" className="text-sm font-medium">Active (visible to sellers)</label>
        </div>
        {error && (
          <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">{error}</div>
        )}
        <div className="flex gap-3 pt-2">
          <button id="update-product-btn" type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Update Product</>}
          </button>
          <Link href="/admin/products" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
