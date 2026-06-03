import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq, ilike, or, and, desc } from "drizzle-orm";
import { auth } from "@/auth";

// GET /api/products - list all active products (with optional search/filter)
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const unit = searchParams.get("unit") || "";

    let query = db
      .select()
      .from(products)
      .where(
        and(
          eq(products.isActive, true),
          search
            ? or(
                ilike(products.name, `%${search}%`),
                ilike(products.sku, `%${search}%`),
                ilike(products.description, `%${search}%`),
                ilike(products.category, `%${search}%`)
              )
            : undefined,
          category ? ilike(products.category, `%${category}%`) : undefined,
          unit ? eq(products.baseUnit, unit as any) : undefined
        )
      )
      .orderBy(desc(products.createdAt));

    const result = await query;
    return NextResponse.json({ products: result });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/products - create product (admin only)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { name, sku, description, category, baseUnit, basePrice, stockQuantity } = body;

    if (!name || !baseUnit || basePrice === undefined) {
      return NextResponse.json({ error: "name, baseUnit, and basePrice are required" }, { status: 400 });
    }

    const [product] = await db
      .insert(products)
      .values({
        name,
        sku: sku || null,
        description: description || null,
        category: category || null,
        baseUnit,
        basePrice: String(basePrice),
        stockQuantity: String(stockQuantity || 0),
      })
      .returning();

    return NextResponse.json({ product }, { status: 201 });
  } catch (error: any) {
    if (error?.code === "23505") {
      return NextResponse.json({ error: "SKU already exists" }, { status: 409 });
    }
    console.error("POST /api/products error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
