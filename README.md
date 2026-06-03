# AasaMedChem — Inventory & Order Management System

A full-stack inventory and order management platform built for the AasaMedChem hackathon assignment. Enables admins to manage chemical product inventory and sellers to browse, search, and place quotations with flexible unit ordering.

**Live URL:** [https://aasamedchem-inventory.vercel.app](https://aasamedchem-inventory.vercel.app)

---

## Features

### Admin
- 📊 **Dashboard** — Real-time stats (products, sellers, quotations, revenue)
- 📦 **Product Management** — Create, edit, archive products with SKU/category/description
- 🏭 **Inventory View** — Stock levels with low-stock alerts and total inventory value
- 📋 **Quotation Management** — View all quotations, approve / reject / fulfill with notes

### Seller / User
- 🔍 **Product Browse** — Search by name/SKU/category, filter by unit dimension
- 💰 **Live Price Preview** — Real-time price calculation as unit or quantity changes
- 🛒 **Cart System** — Add multiple products with any supported unit
- 📝 **Quotation Placement** — Review order with unit conversion transparency, submit
- 📜 **My Quotations** — Track order status and view admin responses

### Core
- 🔐 **Role-Based Auth** — Admin and Seller roles via NextAuth.js JWT
- 📐 **Unit Conversion** — Full g/kg/mL/L/unit support with consistent math
- 💸 **INR Pricing** — All prices displayed in ₹, stored internally in paise

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, TypeScript) |
| Database | Neon PostgreSQL (serverless) |
| ORM | Drizzle ORM |
| Auth | NextAuth.js v5 (credentials + JWT) |
| Styling | Tailwind CSS v4 + custom design system |
| Deployment | Vercel |

### High-Level Architecture

```
Browser
  │
  ├─► Next.js App Router (SSR/Client)
  │     ├─ /app/(auth)/*     → Login / Register pages
  │     ├─ /app/admin/*      → Server + Client Components
  │     ├─ /app/seller/*     → Client Components with hooks
  │     └─ /app/api/*        → API Route Handlers
  │           ├─ /api/auth   → NextAuth.js
  │           ├─ /api/products
  │           └─ /api/quotations
  │
  └─► Neon PostgreSQL
        via Drizzle ORM (neon-http driver)
```

---

## Database Schema

### `users`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | Auto-generated |
| name | TEXT | Display name |
| email | TEXT UNIQUE | Login identifier |
| password_hash | TEXT | bcrypt hash (cost 12) |
| role | ENUM | `admin` or `seller` |
| created_at | TIMESTAMPTZ | Auto |
| updated_at | TIMESTAMPTZ | Auto |

### `products`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | Auto-generated |
| name | TEXT | Product name |
| sku | TEXT UNIQUE NULL | Optional SKU code |
| description | TEXT NULL | Product details |
| category | TEXT NULL | e.g. "Solvents" |
| base_unit | ENUM | `g`, `mL`, or `unit` — the canonical storage unit |
| base_price | **NUMERIC(20,6)** | Price per 1 base_unit in **paise** |
| stock_quantity | **NUMERIC(20,6)** | Current stock in base_unit |
| is_active | BOOLEAN | Soft-delete flag |

### `quotations`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | Auto-generated |
| user_id | UUID FK → users | Seller who placed it |
| status | ENUM | `pending`, `approved`, `rejected`, `fulfilled` |
| total_amount | **NUMERIC(20,2)** | Sum of all line totals in **paise** |
| notes | TEXT NULL | Seller notes |
| admin_notes | TEXT NULL | Admin response |

### `quotation_items`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | Auto-generated |
| quotation_id | UUID FK → quotations | Parent quotation |
| product_id | UUID FK → products | Product ordered |
| ordered_unit | ENUM | Unit chosen by seller (g/kg/mL/L/unit) |
| ordered_quantity | **NUMERIC(20,6)** | Qty in ordered_unit |
| base_quantity | **NUMERIC(20,6)** | Qty converted to product's base_unit |
| unit_price | **NUMERIC(20,6)** | Price per 1 ordered_unit in paise |
| total_price | **NUMERIC(20,2)** | ordered_quantity × unit_price in paise |

---

## Unit Storage & Conversion Strategy

### Why NUMERIC(20,6)?
- `NUMERIC` avoids all floating-point rounding errors (unlike `FLOAT` or `DOUBLE`)
- `(20,6)` = up to 14 digits before decimal, 6 after
- Supports chemicals priced at sub-paise precision (e.g., ₹0.001234/g = 0.1234 paise/g)
- Supports large warehouse quantities (millions of grams)

### Base Units
| Dimension | Base Unit | Rationale |
|---|---|---|
| Weight | **grams (g)** | Smallest practical weight unit, no risk of fractional base values for mg-scale purchases |
| Volume | **milliliters (mL)** | Smallest practical volume unit |
| Count | **unit** | No conversion needed |

### Conversion Factors
```
Weight:  1 kg  = 1000 g
Volume:  1 L   = 1000 mL
Count:   1 unit = 1 unit
```

### Price Storage
- **All prices stored as PAISE (INR × 100)**
- Reason: eliminates rounding errors when doing `quantity × price` for totals
- Example: ₹2.50/g → stored as `250` paise/g
- Display: paise ÷ 100 formatted with `Intl.NumberFormat('en-IN', { currency: 'INR' })`

### Conversion Flow (where it happens)
1. **Admin creates product** → enters price in ₹ → UI converts to paise → stored in DB
2. **Seller selects unit** → `getPricePerUnit(basePricePaise, orderedUnit)` calculates display price live
3. **Seller submits order** → API server calls `toBaseUnit()`, `calculateTotalPrice()` → stored in `base_quantity` + `total_price`
4. **Admin views order** → both `ordered_quantity` (user's unit) and `base_quantity` (stored unit) shown side-by-side for verification

### Key Formulas (in `src/lib/units.ts`)
```typescript
// Convert to base unit
toBaseUnit(qty, 'kg') → qty × 1000        // kg → g

// Price per ordered unit (from base price in paise)
getPricePerUnit(basePaisePer_g, 'kg') → basePaise × 1000   // ₹/g → ₹/kg

// Line total
calculateTotalPrice(qty, 'kg', basePaise) → toBaseUnit(qty, 'kg') × basePaise
```

---

## Local Setup

### 1. Prerequisites
- Node.js 18+
- A [Neon](https://neon.tech) PostgreSQL project

### 2. Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/aasamedchem-assignment.git
cd aasamedchem-assignment
npm install
```

### 3. Environment Variables
```bash
cp .env.local.example .env.local
```
Edit `.env.local`:
```env
DATABASE_URL="postgresql://user:password@your-neon-host/dbname?sslmode=require"
AUTH_SECRET="run: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"
AUTH_URL="http://localhost:3000"
```

### 4. Push Schema to Neon
```bash
npm run db:push
```

### 5. Seed Database (creates test users + products)
```bash
npm run db:seed
```

### 6. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

---

## Deployment on Vercel

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "feat: initial implementation"
git remote add origin https://github.com/YOUR_USERNAME/aasamedchem-assignment.git
git push -u origin main
```

### 2. Connect Vercel
1. Go to [vercel.com](https://vercel.com) → Import Project → Select your GitHub repo
2. Add environment variables in Vercel dashboard:
   - `DATABASE_URL` — your Neon connection string
   - `AUTH_SECRET` — `openssl rand -base64 32`
   - `NEXTAUTH_URL` — `https://your-app.vercel.app`
   - `AUTH_URL` — `https://your-app.vercel.app`
3. Deploy

### Re-deploying
Push any commit to `main` → Vercel auto-deploys.

---

## Test Credentials

| Role | Email | Password |
|---|---|---|
| **Admin** | admin@aasamedchem.com | admin123 |
| **Seller** | seller@aasamedchem.com | seller123 |

---

## How to Use Each Panel

### Admin Flow
1. Login as admin → auto-redirected to `/admin/dashboard`
2. **Products** → Add products with base unit and price in ₹
3. **Inventory** → View stock levels and total value
4. **Quotations** → View all orders, click to see details with unit conversions, approve/reject/fulfill

### Seller Flow
1. Login as seller → auto-redirected to `/seller/dashboard`
2. **Browse** → Search or filter products; select unit (e.g., `kg`) and quantity
3. Live price shows: `2 kg × ₹500/kg = ₹1,000` (converted from ₹0.50/g internally)
4. Add to cart → Cart drawer shows subtotals
5. **Cart** → Review full order, internal base qty shown for transparency, submit
6. **My Quotations** → Track status updates from admin

---

## Design Decisions

### Why paise instead of INR floats?
Money math with floats causes rounding errors. `0.1 + 0.2 !== 0.3` in IEEE 754.
Using integer paise + PostgreSQL `NUMERIC` ensures exact arithmetic.

### Why store `base_quantity` in quotation_items?
- Allows admin to verify conversions (`3 kg → 3000 g`) without recalculating
- Enables inventory deduction by simple subtraction (no conversion at fulfillment)
- Historical correctness even if conversion factors change

### Why soft-delete products?
Existing quotation_items reference products. Hard-deleting would break historical order records.
`is_active = false` hides from sellers while preserving FK integrity.

### Why sessionStorage for cart?
- No backend cart table needed (simpler schema)
- Persists across tab navigation within the session
- Naturally clears when browser is closed (appropriate for a quotation tool)
