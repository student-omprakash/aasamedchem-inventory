import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, quotations, users } from "@/db/schema";
import { eq, count, sql } from "drizzle-orm";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [totalProducts] = await db
      .select({ count: count() })
      .from(products)
      .where(eq(products.isActive, true));

    const [totalUsers] = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.role, "seller"));

    const [totalQuotations] = await db.select({ count: count() }).from(quotations);

    const [pendingQuotations] = await db
      .select({ count: count() })
      .from(quotations)
      .where(eq(quotations.status, "pending"));

    const [totalRevenue] = await db
      .select({ total: sql<string>`COALESCE(SUM(total_amount), 0)` })
      .from(quotations)
      .where(eq(quotations.status, "fulfilled"));

    const recentQuotations = await db.query.quotations.findMany({
      with: { user: { columns: { name: true, email: true } } },
      orderBy: [sql`created_at DESC`],
      limit: 5,
    });

    return NextResponse.json({
      stats: {
        totalProducts: totalProducts.count,
        totalSellers: totalUsers.count,
        totalQuotations: totalQuotations.count,
        pendingQuotations: pendingQuotations.count,
        totalRevenuePaise: totalRevenue.total,
      },
      recentQuotations,
    });
  } catch (error) {
    console.error("GET /api/admin/stats:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
