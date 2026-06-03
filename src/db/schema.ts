import { pgTable, uuid, text, numeric, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const roleEnum = pgEnum("role", ["admin", "seller"]);

export const quotationStatusEnum = pgEnum("quotation_status", [
  "pending",
  "approved",
  "rejected",
  "fulfilled",
]);

export const baseUnitEnum = pgEnum("base_unit", ["g", "mL", "unit"]);

export const orderedUnitEnum = pgEnum("ordered_unit", ["g", "kg", "mL", "L", "unit"]);

// ─── Users ────────────────────────────────────────────────────────────────────

/**
 * Stores authenticated users.
 * role: 'admin' can manage products and view all orders.
 *       'seller' can browse products and place quotations.
 * password_hash: bcrypt hash, never stored in plain text.
 */
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("seller"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ─── Products ─────────────────────────────────────────────────────────────────

/**
 * Core product table.
 *
 * base_unit: the canonical storage unit ('g' for weight, 'mL' for volume, 'unit' for count).
 *   All quantities for this product are stored in this unit.
 *
 * base_price: NUMERIC(20,6) — price per ONE base unit, stored in PAISE (1 INR = 100 paise).
 *   Using paise avoids floating-point rounding errors for monetary math.
 *   NUMERIC(20,6) supports up to 14 digits before decimal and 6 after,
 *   which handles sub-paise precision for very cheap/expensive items.
 *
 * stock_quantity: NUMERIC(20,6) — current stock in base units.
 *   High precision required for chemicals sold in fractional grams/mL.
 */
export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").unique(),
  description: text("description"),
  category: text("category"),
  baseUnit: baseUnitEnum("base_unit").notNull(),
  // Price per 1 base unit in PAISE. NUMERIC(20,6) for high precision.
  basePrice: numeric("base_price", { precision: 20, scale: 6 }).notNull(),
  // Stock in base units. NUMERIC(20,6) to handle fractional quantities.
  stockQuantity: numeric("stock_quantity", { precision: 20, scale: 6 }).notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ─── Quotations ───────────────────────────────────────────────────────────────

/**
 * A quotation/order placed by a seller.
 * total_amount: NUMERIC(20,2) — sum of all item totals in PAISE.
 *   Two decimal places are sufficient for total paise sums.
 */
export const quotations = pgTable("quotations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  status: quotationStatusEnum("status").notNull().default("pending"),
  // Total in PAISE, NUMERIC(20,2)
  totalAmount: numeric("total_amount", { precision: 20, scale: 2 }).notNull().default("0"),
  notes: text("notes"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ─── Quotation Items ──────────────────────────────────────────────────────────

/**
 * Individual line items within a quotation.
 *
 * ordered_unit: the unit the seller chose when placing the order (e.g., 'kg' even if base is 'g').
 * ordered_quantity: NUMERIC(20,6) — quantity in ordered_unit as entered by user.
 * base_quantity: NUMERIC(20,6) — ordered_quantity converted to base_unit.
 *   Stored for admin verification and inventory deduction.
 * unit_price: NUMERIC(20,6) — price per 1 ordered_unit in PAISE.
 *   Derived from base_price * conversion_factor.
 * total_price: NUMERIC(20,2) — ordered_quantity * unit_price in PAISE.
 *
 * Both ordered and base quantities are stored so admins can see exactly
 * what the user ordered and verify the conversion is correct.
 */
export const quotationItems = pgTable("quotation_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  quotationId: uuid("quotation_id")
    .references(() => quotations.id, { onDelete: "cascade" })
    .notNull(),
  productId: uuid("product_id")
    .references(() => products.id, { onDelete: "restrict" })
    .notNull(),
  orderedUnit: orderedUnitEnum("ordered_unit").notNull(),
  // Quantity as entered by user, in orderedUnit
  orderedQuantity: numeric("ordered_quantity", { precision: 20, scale: 6 }).notNull(),
  // Converted quantity in product's base unit (for inventory & verification)
  baseQuantity: numeric("base_quantity", { precision: 20, scale: 6 }).notNull(),
  // Price per 1 orderedUnit in PAISE
  unitPrice: numeric("unit_price", { precision: 20, scale: 6 }).notNull(),
  // Total: orderedQuantity * unitPrice in PAISE
  totalPrice: numeric("total_price", { precision: 20, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  quotations: many(quotations),
}));

export const productsRelations = relations(products, ({ many }) => ({
  quotationItems: many(quotationItems),
}));

export const quotationsRelations = relations(quotations, ({ one, many }) => ({
  user: one(users, { fields: [quotations.userId], references: [users.id] }),
  items: many(quotationItems),
}));

export const quotationItemsRelations = relations(quotationItems, ({ one }) => ({
  quotation: one(quotations, {
    fields: [quotationItems.quotationId],
    references: [quotations.id],
  }),
  product: one(products, {
    fields: [quotationItems.productId],
    references: [products.id],
  }),
}));

// ─── Types ────────────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Quotation = typeof quotations.$inferSelect;
export type NewQuotation = typeof quotations.$inferInsert;
export type QuotationItem = typeof quotationItems.$inferSelect;
export type NewQuotationItem = typeof quotationItems.$inferInsert;
