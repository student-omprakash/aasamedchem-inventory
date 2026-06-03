/**
 * Database seed script
 * Run: npx tsx src/db/seed.ts
 *
 * Creates test admin and seller users, plus sample products.
 */
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";
import { inrToPaise } from "@/lib/units";
import bcrypt from "bcryptjs";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

async function seed() {
  console.log("🌱 Seeding database...");

  // Create admin user
  const adminHash = await bcrypt.hash("admin123", 12);
  await db
    .insert(schema.users)
    .values({
      name: "Admin User",
      email: "admin@aasamedchem.com",
      passwordHash: adminHash,
      role: "admin",
    })
    .onConflictDoNothing();

  // Create seller user
  const sellerHash = await bcrypt.hash("seller123", 12);
  await db
    .insert(schema.users)
    .values({
      name: "Test Seller",
      email: "seller@aasamedchem.com",
      passwordHash: sellerHash,
      role: "seller",
    })
    .onConflictDoNothing();

  // Sample products (base prices in paise per base unit)
  const sampleProducts = [
    // Weight-based (g)
    {
      name: "Sodium Chloride",
      sku: "NACL-001",
      description: "Laboratory grade sodium chloride (NaCl), purity ≥99.5%",
      category: "Inorganic Salts",
      baseUnit: "g" as const,
      basePrice: String(inrToPaise(0.5)),     // ₹0.50 per gram = 50 paise/g
      stockQuantity: "50000",                  // 50 kg in grams
    },
    {
      name: "Glucose Anhydrous",
      sku: "GLUC-001",
      description: "Anhydrous D-Glucose, analytical grade",
      category: "Sugars",
      baseUnit: "g" as const,
      basePrice: String(inrToPaise(2.5)),     // ₹2.50 per gram
      stockQuantity: "10000",                  // 10 kg
    },
    {
      name: "Activated Charcoal",
      sku: "CHAR-001",
      description: "Activated charcoal powder for purification",
      category: "Adsorbents",
      baseUnit: "g" as const,
      basePrice: String(inrToPaise(1.2)),     // ₹1.20 per gram
      stockQuantity: "25000",
    },
    {
      name: "Potassium Permanganate",
      sku: "KMNO4-001",
      description: "KMnO4 - strong oxidizing agent, analytical grade",
      category: "Oxidants",
      baseUnit: "g" as const,
      basePrice: String(inrToPaise(3.8)),     // ₹3.80 per gram
      stockQuantity: "5000",
    },
    // Volume-based (mL)
    {
      name: "Ethanol (95%)",
      sku: "ETOH-001",
      description: "95% Ethanol, reagent grade",
      category: "Solvents",
      baseUnit: "mL" as const,
      basePrice: String(inrToPaise(0.8)),     // ₹0.80 per mL
      stockQuantity: "100000",                 // 100 L
    },
    {
      name: "Methanol",
      sku: "MEOH-001",
      description: "Methanol HPLC grade, ≥99.9% purity",
      category: "Solvents",
      baseUnit: "mL" as const,
      basePrice: String(inrToPaise(1.1)),     // ₹1.10 per mL
      stockQuantity: "50000",
    },
    {
      name: "Hydrochloric Acid (35%)",
      sku: "HCL-001",
      description: "HCl 35% aqueous solution, analytical reagent",
      category: "Acids",
      baseUnit: "mL" as const,
      basePrice: String(inrToPaise(0.45)),    // ₹0.45 per mL
      stockQuantity: "20000",
    },
    {
      name: "Acetonitrile",
      sku: "ACN-001",
      description: "Acetonitrile HPLC grade, ≥99.9%",
      category: "Solvents",
      baseUnit: "mL" as const,
      basePrice: String(inrToPaise(2.2)),     // ₹2.20 per mL
      stockQuantity: "30000",
    },
    // Count-based (unit)
    {
      name: "Filter Paper (Whatman No. 1)",
      sku: "FP-W1-001",
      description: "Whatman No. 1 filter paper, 90mm diameter, pack of 100",
      category: "Lab Consumables",
      baseUnit: "unit" as const,
      basePrice: String(inrToPaise(15)),      // ₹15 per unit
      stockQuantity: "500",
    },
    {
      name: "Volumetric Flask 100mL",
      sku: "VF-100-001",
      description: "Class A borosilicate glass volumetric flask, 100mL",
      category: "Glassware",
      baseUnit: "unit" as const,
      basePrice: String(inrToPaise(280)),     // ₹280 per unit
      stockQuantity: "50",
    },
  ];

  for (const product of sampleProducts) {
    await db.insert(schema.products).values(product).onConflictDoNothing();
  }

  console.log("✅ Seed complete!");
  console.log("\nTest credentials:");
  console.log("  Admin:  admin@aasamedchem.com / admin123");
  console.log("  Seller: seller@aasamedchem.com / seller123");
}

seed().catch(console.error);
