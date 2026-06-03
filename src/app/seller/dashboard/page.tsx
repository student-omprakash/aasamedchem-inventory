"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search, Filter, ShoppingCart, Plus, Minus, Package, X, ChevronDown,
} from "lucide-react";
import {
  getCompatibleUnits, getPricePerUnit, calculateTotalPrice,
  formatINR, UNIT_SHORT, UNIT_LABELS, ALL_UNITS, inrToPaise, paiseToInr,
  toBaseUnit,
} from "@/lib/units";
import type { SupportedUnit } from "@/lib/units";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  category: string | null;
  baseUnit: string;
  basePrice: string;
  stockQuantity: string;
};

type CartItem = {
  product: Product;
  orderedUnit: SupportedUnit;
  orderedQuantity: number;
};

const UNIT_FILTER_OPTIONS = [
  { value: "", label: "All Units" },
  { value: "g", label: "Weight (g/kg)" },
  { value: "mL", label: "Volume (mL/L)" },
  { value: "unit", label: "Count (units)" },
];

export default function SellerDashboard() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, { qty: string; unit: SupportedUnit }>>({});

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (unitFilter) params.set("unit", unitFilter);
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
    } finally {
      setLoading(false);
    }
  }, [search, unitFilter]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 300);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  // Initialize quantity state for each product
  useEffect(() => {
    setQuantities((prev) => {
      const next = { ...prev };
      products.forEach((p) => {
        if (!next[p.id]) {
          next[p.id] = { qty: "1", unit: p.baseUnit as SupportedUnit };
        }
      });
      return next;
    });
  }, [products]);

  function getProductState(productId: string, baseUnit: string) {
    return quantities[productId] || { qty: "1", unit: baseUnit as SupportedUnit };
  }

  function updateUnit(productId: string, unit: SupportedUnit) {
    setQuantities((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], unit },
    }));
  }

  function updateQty(productId: string, qty: string) {
    setQuantities((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], qty },
    }));
  }

  function addToCart(product: Product) {
    const state = getProductState(product.id, product.baseUnit);
    const qty = parseFloat(state.qty);
    if (!qty || qty <= 0) return;

    setCart((prev) => {
      const existing = prev.findIndex((ci) => ci.product.id === product.id);
      if (existing !== -1) {
        const updated = [...prev];
        updated[existing] = { ...updated[existing], orderedQuantity: qty, orderedUnit: state.unit };
        return updated;
      }
      return [...prev, { product, orderedUnit: state.unit, orderedQuantity: qty }];
    });
    setCartOpen(true);
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((ci) => ci.product.id !== productId));
  }

  function cartTotal() {
    return cart.reduce((sum, item) => {
      const basePricePaise = parseFloat(item.product.basePrice);
      return sum + calculateTotalPrice(item.orderedQuantity, item.orderedUnit, basePricePaise);
    }, 0);
  }

  function placeOrder() {
    if (cart.length === 0) return;
    // Persist cart to sessionStorage and navigate to checkout
    sessionStorage.setItem("cart", JSON.stringify(cart));
    router.push("/seller/cart");
  }

  return (
    <div className="space-y-6 animate-fade-in relative">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Browse Products</h1>
          <p className="text-muted-foreground text-sm mt-1">Search and add products to your quotation</p>
        </div>
        <button
          id="open-cart-btn"
          onClick={() => setCartOpen(true)}
          className="btn-primary relative"
        >
          <ShoppingCart className="w-4 h-4" />
          Cart
          {cart.length > 0 && (
            <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-primary text-xs flex items-center justify-center font-bold">
              {cart.length}
            </span>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-xl p-4 flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            id="seller-search"
            type="text"
            placeholder="Search products, SKU, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <select
            id="unit-filter"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="input-field pl-10 pr-8 appearance-none min-w-40"
          >
            {UNIT_FILTER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card rounded-2xl p-6 h-48 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16">
          <Package className="w-12 h-12 mx-auto text-muted-foreground mb-3 opacity-40" />
          <p className="text-muted-foreground">No products found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {products.map((product) => {
            const state = getProductState(product.id, product.baseUnit);
            const compatibleUnits = getCompatibleUnits(product.baseUnit as SupportedUnit);
            const basePricePaise = parseFloat(product.basePrice);
            const priceForSelectedUnit = getPricePerUnit(basePricePaise, state.unit);
            const qty = parseFloat(state.qty) || 0;
            const lineTotal = qty > 0
              ? calculateTotalPrice(qty, state.unit, basePricePaise)
              : 0;
            const inCart = cart.some((ci) => ci.product.id === product.id);

            return (
              <div
                key={product.id}
                className={`glass-card rounded-2xl p-5 space-y-4 transition-all duration-200 hover:border-primary/30 ${inCart ? "border-primary/30 bg-primary/5" : ""}`}
              >
                {/* Header */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm leading-tight">{product.name}</h3>
                    {inCart && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30 flex-shrink-0">
                        In Cart
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {product.sku && (
                      <span className="text-xs text-muted-foreground font-mono">{product.sku}</span>
                    )}
                    {product.category && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground">
                        {product.category}
                      </span>
                    )}
                  </div>
                  {product.description && (
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{product.description}</p>
                  )}
                </div>

                {/* Pricing */}
                <div className="p-3 rounded-xl bg-secondary/50 border border-border/50">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Base price ({product.baseUnit})</span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatINR(basePricePaise)}/{product.baseUnit}
                    </span>
                  </div>
                  {state.unit !== product.baseUnit && (
                    <div className="flex justify-between text-xs mt-1">
                      <span className="text-muted-foreground">Price per {state.unit}</span>
                      <span className="font-mono font-semibold text-primary">
                        {formatINR(priceForSelectedUnit)}/{state.unit}
                      </span>
                    </div>
                  )}
                </div>

                {/* Unit + Quantity Selector */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Unit</label>
                      <select
                        value={state.unit}
                        onChange={(e) => updateUnit(product.id, e.target.value as SupportedUnit)}
                        className="input-field text-xs py-2"
                        id={`unit-select-${product.id}`}
                      >
                        {compatibleUnits.map((u) => (
                          <option key={u} value={u}>{UNIT_SHORT[u]}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Quantity</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={state.qty}
                        onChange={(e) => updateQty(product.id, e.target.value)}
                        className="input-field text-xs py-2"
                        id={`qty-input-${product.id}`}
                      />
                    </div>
                  </div>

                  {/* Live total preview */}
                  {qty > 0 && (
                    <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-primary/5 border border-primary/20">
                      <span className="text-muted-foreground">
                        {qty} {state.unit} × {formatINR(priceForSelectedUnit)}
                      </span>
                      <span className="font-mono font-bold text-primary">
                        = {formatINR(lineTotal)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Add to Cart */}
                <button
                  id={`add-cart-${product.id}`}
                  onClick={() => addToCart(product)}
                  disabled={qty <= 0}
                  className={`btn-primary w-full text-sm py-2 ${inCart ? "bg-primary/70" : ""}`}
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  {inCart ? "Update Cart" : "Add to Cart"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="flex-1 bg-black/50 backdrop-blur-sm"
            onClick={() => setCartOpen(false)}
          />
          <div className="w-full max-w-md bg-card border-l border-border flex flex-col animate-slide-in">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">Your Cart</h2>
                <p className="text-xs text-muted-foreground">{cart.length} item{cart.length !== 1 ? "s" : ""}</p>
              </div>
              <button onClick={() => setCartOpen(false)} className="p-2 hover:bg-secondary rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">Your cart is empty</p>
              ) : (
                cart.map((item) => {
                  const basePricePaise = parseFloat(item.product.basePrice);
                  const lineTotal = calculateTotalPrice(item.orderedQuantity, item.orderedUnit, basePricePaise);
                  const baseQty = toBaseUnit(item.orderedQuantity, item.orderedUnit);
                  return (
                    <div key={item.product.id} className="glass-card rounded-xl p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-medium text-sm">{item.product.name}</h4>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-muted-foreground hover:text-red-400 transition-colors p-0.5"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Ordered:</span>
                          <span className="font-mono">{item.orderedQuantity} {item.orderedUnit}</span>
                        </div>
                        {item.orderedUnit !== item.product.baseUnit && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">≡ Base qty:</span>
                            <span className="font-mono text-muted-foreground">{baseQty} {item.product.baseUnit}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-semibold">
                          <span className="text-muted-foreground">Subtotal:</span>
                          <span className="font-mono text-primary">{formatINR(lineTotal)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-border space-y-4">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Total</span>
                  <span className="font-mono font-bold text-xl text-primary">{formatINR(cartTotal())}</span>
                </div>
                <button
                  id="proceed-checkout-btn"
                  onClick={placeOrder}
                  className="btn-primary w-full"
                >
                  Proceed to Quotation →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
