import { db } from "@/db";
import { quotations } from "@/db/schema";
import { desc } from "drizzle-orm";
import Link from "next/link";
import { formatDate, getStatusColor, capitalize } from "@/lib/utils";
import { formatINR } from "@/lib/units";
import { ClipboardList, Eye } from "lucide-react";

export default async function AdminQuotationsPage() {
  const allQuotations = await db.query.quotations.findMany({
    with: {
      user: { columns: { id: true, name: true, email: true } },
      items: true,
    },
    orderBy: [desc(quotations.createdAt)],
  });

  const statusCounts = allQuotations.reduce<Record<string, number>>((acc, q) => {
    acc[q.status] = (acc[q.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Quotations</h1>
        <p className="text-muted-foreground text-sm mt-1">All orders placed by sellers</p>
      </div>

      {/* Status pills */}
      <div className="flex gap-3 flex-wrap">
        {["pending", "approved", "rejected", "fulfilled"].map((s) => (
          <div key={s} className={`status-badge ${getStatusColor(s)} px-4 py-1.5 text-sm`}>
            {capitalize(s)}: <strong>{statusCounts[s] || 0}</strong>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left">Seller</th>
                <th className="text-left">Placed</th>
                <th className="text-center">Items</th>
                <th className="text-right">Total</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {allQuotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <ClipboardList className="w-8 h-8 mx-auto text-muted-foreground mb-2 opacity-50" />
                    <p className="text-muted-foreground text-sm">No quotations yet</p>
                  </td>
                </tr>
              ) : (
                allQuotations.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <div className="font-medium text-sm">{(q as any).user?.name || "—"}</div>
                      <div className="text-xs text-muted-foreground">{(q as any).user?.email}</div>
                    </td>
                    <td className="text-xs text-muted-foreground">{formatDate(q.createdAt)}</td>
                    <td className="text-center">
                      <span className="text-sm font-medium">{(q as any).items?.length || 0}</span>
                    </td>
                    <td className="text-right font-mono font-semibold text-sm">
                      {formatINR(parseFloat(q.totalAmount))}
                    </td>
                    <td className="text-center">
                      <span className={`status-badge ${getStatusColor(q.status)}`}>
                        {q.status}
                      </span>
                    </td>
                    <td className="text-center">
                      <Link
                        href={`/admin/quotations/${q.id}`}
                        className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
