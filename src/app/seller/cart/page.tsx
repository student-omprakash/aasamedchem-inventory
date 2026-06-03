"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShoppingCart, Trash2, SendHorizonal, Loader2, X } from "lucide-react";
import {
  calculateTotalPrice, formatINR, UNIT_SHORT, toBaseUnit, getPricePerUnit,
} from "@/lib/units";
import type { SupportedUnit } from "@/lib/units";

type CartItem = {
  product: {
    id: string;
    name: string;
    sku: string | null;
    baseUnit: string;
    basePrice: string;
    category: string | null;
  };
  orderedUnit: SupportedUnit;
  orderedQuantity: number;
};

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = sessionStorage.getItem("cart");
    if (stored) setCart(JSON.parse(stored));
  }, []);

  function removeItem(productId: string) {
    const next = cart.filter((ci) => ci.product.id !== productId);
    setCart(next);
    sessionStorage.setItem("cart", JSON.stringify(next));
  }

  function cartTotal() {
    return cart.reduce((sum, item) => {
      const basePricePaise = parseFloat(item.product.basePrice);
      return sum + calculateTotalPrice(item.orderedQuantity, item.orderedUnit, basePricePaise);
    }, 0);
  }

  async function placeQuotation() {
    if (cart.length === 0) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((ci) => ({
            productId: ci.product.id,
            orderedUnit: ci.orderedUnit,
            orderedQuantity: ci.orderedQuantity,
          })),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to place quotation");
      } else {
        sessionStorage.removeItem("cart");
        setCart([]);
        setSuccess(true);
        setTimeout(() => router.push("/seller/quotations"), 2000);
      }
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="w-20 h-20 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center mb-6">
          <SendHorizonal className="w-10 h-10 text-green-400" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Quotation Placed!</h2>
        <p className="text-muted-foreground text-center">
          Your quotation has been submitted for review.<br/>Redirecting to your quotations...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl animate-fade-in space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/seller/dashboard" className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Review Quotation</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Review your items before submitting</p>
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground mb-3 opacity-40" />
          <p className="text-muted-foreground mb-4">Your cart is empty</p>
          <Link href="/seller/dashboard" className="btn-primary">Browse Products</Link>
        </div>
      ) : (
        <>
          {/* Items Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-border/50">
              <h2 className="font-semibold">Order Items</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full data-table">
                <thead>
                  <tr className="border-b border-border/50 bg-secondary/20">
                    <th className="text-left">Product</th>
                    <th className="text-right">Qty (Ordered)</th>
                    <th className="text-right">Unit Price</th>
                    <th className="text-right">Subtotal</th>
                    <th className="text-center">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => {
                    const basePricePaise = parseFloat(item.product.basePrice);
                    const unitPrice = getPricePerUnit(basePricePaise, item.orderedUnit);
                    const subtotal = calculateTotalPrice(item.orderedQuantity, item.orderedUnit, basePricePaise);
                    const baseQty = toBaseUnit(item.orderedQuantity, item.orderedUnit);

                    return (
                      <tr key={item.product.id}>
                        <td>
                          <div className="font-medium">{item.product.name}</div>
                          {item.product.sku && (
                            <div className="text-xs text-muted-foreground font-mono">{item.product.sku}</div>
                          )}
                          {item.orderedUnit !== item.product.baseUnit && (
                            <div className="text-xs text-muted-foreground mt-0.5">
                              ≡ {baseQty.toLocaleString("en-IN")} {item.product.baseUnit} (internal)
                            </div>
                          )}
                        </td>
                        <td className="text-right font-mono">
                          <span className="font-semibold">{item.orderedQuantity}</span>
                          <span className="text-muted-foreground ml-1">{item.orderedUnit}</span>
                        </td>
                        <td className="text-right font-mono text-sm">
                          {formatINR(unitPrice)}/{item.orderedUnit}
                        </td>
                        <td className="text-right font-mono font-semibold">
                          {formatINR(subtotal)}
                        </td>
                        <td className="text-center">
                          <button
                            onClick={() => removeItem(item.product.id)}
                            className="p-1.5 hover:bg-red-400/10 text-muted-foreground hover:text-red-400 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border bg-secondary/20">
                    <td colSpan={3} className="text-right font-semibold px-4 py-3">Grand Total</td>
                    <td className="text-right font-bold text-xl px-4 py-3 text-primary font-mono">
                      {formatINR(cartTotal())}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Notes + Submit */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="order-notes">
                Additional Notes (optional)
              </label>
              <textarea
                id="order-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requirements, delivery instructions..."
                rows={3}
                className="input-field resize-none"
              />
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
                {error}
              </div>
            )}

            <button
              id="place-quotation-btn"
              onClick={placeQuotation}
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <><SendHorizonal className="w-4 h-4" /> Place Quotation</>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
