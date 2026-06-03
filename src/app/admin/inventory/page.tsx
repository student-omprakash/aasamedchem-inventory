import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatINR } from "@/lib/units";

import { Warehouse, TrendingDown, AlertTriangle } from "lucide-react";

export default async function InventoryPage() {
  const allProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(products.category, products.name);

  const lowStock = allProducts.filter((p) => parseFloat(p.stockQuantity) < 1000);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Inventory</h1>
        <p className="text-muted-foreground text-sm mt-1">Current stock levels for all active products</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
              <Warehouse className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{allProducts.length}</p>
              <p className="text-xs text-muted-foreground">Active Products</p>
            </div>
          </div>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-500/15 text-yellow-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{lowStock.length}</p>
              <p className="text-xs text-muted-foreground">Low Stock Items</p>
            </div>
          </div>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/15 text-green-400 flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {formatINR(
                  allProducts.reduce(
                    (sum, p) =>
                      sum + parseFloat(p.stockQuantity) * parseFloat(p.basePrice),
                    0
                  )
                )}
              </p>
              <p className="text-xs text-muted-foreground">Total Stock Value</p>
            </div>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border/50">
          <h2 className="font-semibold">Stock Levels</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left">Product</th>
                <th className="text-left">Category</th>
                <th className="text-center">Base Unit</th>
                <th className="text-right">Stock</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Stock Value</th>
                <th className="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {allProducts.map((p) => {
                const qty = parseFloat(p.stockQuantity);
                const price = parseFloat(p.basePrice);
                const stockValue = qty * price;
                const isLow = qty < 1000;
                return (
                  <tr key={p.id} className={isLow ? "bg-yellow-400/5" : ""}>
                    <td>
                      <div className="font-medium">{p.name}</div>
                      {p.sku && <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>}
                    </td>
                    <td className="text-sm text-muted-foreground">{p.category || "—"}</td>
                    <td className="text-center">
                      <span className="font-mono text-sm text-primary">{p.baseUnit}</span>
                    </td>
                    <td className="text-right font-mono font-semibold">
                      {qty.toLocaleString("en-IN")} {p.baseUnit}
                    </td>
                    <td className="text-right font-mono text-sm">
                      {formatINR(price)}/{p.baseUnit}
                    </td>
                    <td className="text-right font-mono text-sm font-semibold">
                      {formatINR(stockValue)}
                    </td>
                    <td className="text-center">
                      {isLow ? (
                        <span className="status-badge text-yellow-400 bg-yellow-400/10 border-yellow-400/20">
                          <AlertTriangle className="w-3 h-3" /> Low
                        </span>
                      ) : (
                        <span className="status-badge text-green-400 bg-green-400/10 border-green-400/20">
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
