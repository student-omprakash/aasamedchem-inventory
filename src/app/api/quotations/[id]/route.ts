import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { quotations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";

type Params = { params: Promise<{ id: string }> };

// GET /api/quotations/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;

    const quotation = await db.query.quotations.findFirst({
      where: eq(quotations.id, id),
      with: {
        user: { columns: { id: true, name: true, email: true } },
        items: {
          with: {
            product: {
              columns: { id: true, name: true, sku: true, baseUnit: true, category: true },
            },
          },
        },
      },
    });

    if (!quotation) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const role = (session.user as any).role;
    const userId = session.user?.id;
    if (role !== "admin" && quotation.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ quotation });
  } catch (error) {
    console.error("GET /api/quotations/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/quotations/[id] - update status (admin only)
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { id } = await params;
    const { status, adminNotes } = await req.json();

    const validStatuses = ["pending", "approved", "rejected", "fulfilled"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const [updated] = await db
      .update(quotations)
      .set({ status, adminNotes: adminNotes || null, updatedAt: new Date() })
      .where(eq(quotations.id, id))
      .returning();

    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ quotation: updated });
  } catch (error) {
    console.error("PATCH /api/quotations/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
