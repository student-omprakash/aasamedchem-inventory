import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { quotations, quotationItems, products } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { auth } from "@/auth";
import { toBaseUnit, getPricePerUnit, calculateTotalPrice } from "@/lib/units";
import type { SupportedUnit } from "@/lib/units";

// GET /api/quotations
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const role = (session.user as any).role;
    const userId = session.user?.id;

    // Admin sees all; sellers see only their own
    const allQuotations = await db.query.quotations.findMany({
      where: role === "admin" ? undefined : eq(quotations.userId, userId!),
      with: {
        user: { columns: { id: true, name: true, email: true } },
        items: {
          with: { product: { columns: { id: true, name: true, sku: true, baseUnit: true } } },
        },
      },
      orderBy: [desc(quotations.createdAt)],
    });

    return NextResponse.json({ quotations: allQuotations });
  } catch (error) {
    console.error("GET /api/quotations:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/quotations - place a new quotation
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { items, notes } = await req.json();
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Items are required" }, { status: 400 });
    }

    // Validate and calculate each item
    let totalPaise = 0;
    const processedItems = [];

    for (const item of items) {
      const { productId, orderedUnit, orderedQuantity } = item;
      if (!productId || !orderedUnit || !orderedQuantity || orderedQuantity <= 0) {
        return NextResponse.json({ error: "Invalid item data" }, { status: 400 });
      }

      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (!product || !product.isActive) {
        return NextResponse.json({ error: `Product ${productId} not found` }, { status: 404 });
      }

      const basePricePaise = parseFloat(product.basePrice);
      const baseQty = toBaseUnit(orderedQuantity, orderedUnit as SupportedUnit);
      const unitPrice = getPricePerUnit(basePricePaise, orderedUnit as SupportedUnit);
      const totalPrice = calculateTotalPrice(orderedQuantity, orderedUnit as SupportedUnit, basePricePaise);

      totalPaise += totalPrice;

      processedItems.push({
        productId,
        orderedUnit,
        orderedQuantity: String(orderedQuantity),
        baseQuantity: String(baseQty),
        unitPrice: String(unitPrice),
        totalPrice: String(totalPrice),
      });
    }

    // Insert quotation + items in a transaction
    const [quotation] = await db
      .insert(quotations)
      .values({
        userId: session.user!.id!,
        totalAmount: String(totalPaise),
        notes: notes || null,
      })
      .returning();

    await db.insert(quotationItems).values(
      processedItems.map((item) => ({ ...item, quotationId: quotation.id }))
    );

    return NextResponse.json({ quotation }, { status: 201 });
  } catch (error) {
    console.error("POST /api/quotations:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
