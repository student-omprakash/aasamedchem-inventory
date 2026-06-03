import { db } from "@/db";
import { products, quotations, users } from "@/db/schema";
import { eq, count, sql } from "drizzle-orm";
import { formatDate, getStatusColor } from "@/lib/utils";
import { formatINR } from "@/lib/units";
import { Package, Users, ClipboardList, Clock, TrendingUp } from "lucide-react";

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  sub,
}: {
  title: string;
  value: string | number;
  icon: any;
  color: string;
  sub?: string;
}) {
  return (
    <div className="glass-card rounded-2xl p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <p className="text-3xl font-bold">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

export default async function AdminDashboard() {
  const [totalProducts] = await db
    .select({ count: count() })
    .from(products)
    .where(eq(products.isActive, true));

  const [totalSellers] = await db
    .select({ count: count() })
    .from(users)
    .where(eq(users.role, "seller"));

  const [totalQuotations] = await db.select({ count: count() }).from(quotations);

  const [pendingQ] = await db
    .select({ count: count() })
    .from(quotations)
    .where(eq(quotations.status, "pending"));

  const [revenue] = await db
    .select({ total: sql<string>`COALESCE(SUM(total_amount), 0)` })
    .from(quotations)
    .where(eq(quotations.status, "fulfilled"));

  const recentQuotations = await db.query.quotations.findMany({
    with: { user: { columns: { name: true, email: true } } },
    orderBy: [sql`created_at DESC`],
    limit: 8,
  });


  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your inventory system</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Active Products"
          value={totalProducts.count}
          icon={Package}
          color="bg-purple-500/15 text-purple-400"
        />
        <StatCard
          title="Registered Sellers"
          value={totalSellers.count}
          icon={Users}
          color="bg-blue-500/15 text-blue-400"
        />
        <StatCard
          title="Total Quotations"
          value={totalQuotations.count}
          icon={ClipboardList}
          color="bg-green-500/15 text-green-400"
          sub={`${pendingQ.count} pending`}
        />
        <StatCard
          title="Revenue (Fulfilled)"
          value={formatINR(parseFloat(revenue.total))}
          icon={TrendingUp}
          color="bg-yellow-500/15 text-yellow-400"
        />
      </div>

      {/* Recent Quotations */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border/50 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Recent Quotations</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Latest orders from sellers</p>
          </div>
          <a href="/admin/quotations" className="text-sm text-primary hover:underline">
            View all →
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50">
                <th className="text-left">Seller</th>
                <th className="text-left">Date</th>
                <th className="text-right">Total</th>
                <th className="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentQuotations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-muted-foreground py-8">
                    No quotations yet
                  </td>
                </tr>
              ) : (
                recentQuotations.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <div className="font-medium text-sm">{(q as any).user?.name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">{(q as any).user?.email}</div>
                    </td>
                    <td className="text-muted-foreground text-xs">{formatDate(q.createdAt)}</td>
                    <td className="text-right font-mono font-semibold">
                      {formatINR(parseFloat(q.totalAmount))}
                    </td>
                    <td className="text-center">
                      <span className={`status-badge ${getStatusColor(q.status)}`}>
                        {q.status}
                      </span>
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
