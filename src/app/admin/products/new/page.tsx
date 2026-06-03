"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { inrToPaise } from "@/lib/units";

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

export default function NewProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    sku: "",
    description: "",
    category: "",
    baseUnit: "g",
    basePrice: "",     // user enters as INR per base unit
    stockQuantity: "0",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.name || !form.baseUnit || !form.basePrice) {
      setError("Name, base unit, and price are required");
      return;
    }
    const priceINR = parseFloat(form.basePrice);
    if (isNaN(priceINR) || priceINR < 0) {
      setError("Price must be a non-negative number");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          basePrice: inrToPaise(priceINR),  // Store as paise
          stockQuantity: parseFloat(form.stockQuantity) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create product");
      } else {
        router.push("/admin/products");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl animate-fade-in">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin/products" className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">New Product</h1>
          <p className="text-muted-foreground text-sm">Add a product to the catalog</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-8 space-y-5">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="prod-name">Product Name *</label>
          <input
            id="prod-name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Sodium Chloride"
            required
            className="input-field"
          />
        </div>

        {/* SKU + Category */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="prod-sku">SKU</label>
            <input
              id="prod-sku"
              name="sku"
              type="text"
              value={form.sku}
              onChange={handleChange}
              placeholder="e.g. NACL-001"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="prod-category">Category</label>
            <select
              id="prod-category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className="input-field"
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="prod-desc">Description</label>
          <textarea
            id="prod-desc"
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Product details, purity, grade..."
            rows={3}
            className="input-field resize-none"
          />
        </div>

        {/* Base Unit */}
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="prod-unit">
            Base Unit (Storage Unit) *
          </label>
          <select
            id="prod-unit"
            name="baseUnit"
            value={form.baseUnit}
            onChange={handleChange}
            className="input-field"
            required
          >
            {BASE_UNITS.map((u) => (
              <option key={u.value} value={u.value}>{u.label}</option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground mt-1.5">
            ℹ️ All stock and prices are stored in this base unit. Sellers can order in any compatible unit.
          </p>
        </div>

        {/* Price + Stock */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="prod-price">
              Price per {form.baseUnit} (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
              <input
                id="prod-price"
                name="basePrice"
                type="number"
                step="0.000001"
                min="0"
                value={form.basePrice}
                onChange={handleChange}
                placeholder="0.00"
                required
                className="input-field pl-8"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Stored internally as paise</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="prod-stock">
              Initial Stock ({form.baseUnit})
            </label>
            <input
              id="prod-stock"
              name="stockQuantity"
              type="number"
              step="0.000001"
              min="0"
              value={form.stockQuantity}
              onChange={handleChange}
              placeholder="0"
              className="input-field"
            />
          </div>
        </div>

        {error && (
          <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button id="save-product-btn" type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save Product</>}
          </button>
          <Link href="/admin/products" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
