"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, Eye, RefreshCw } from "lucide-react";
import { formatDate, getStatusColor } from "@/lib/utils";
import { formatINR } from "@/lib/units";

type Quotation = {
  id: string;
  status: string;
  totalAmount: string;
  createdAt: string;
  items: any[];
  notes: string | null;
};

export default function SellerQuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/quotations")
      .then((r) => r.json())
      .then((data) => setQuotations(data.quotations || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">My Quotations</h1>
        <p className="text-muted-foreground text-sm mt-1">Track the status of your orders</p>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left">Date</th>
                <th className="text-center">Items</th>
                <th className="text-right">Total</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                  </td>
                </tr>
              ) : quotations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12">
                    <ClipboardList className="w-8 h-8 mx-auto text-muted-foreground mb-2 opacity-50" />
                    <p className="text-muted-foreground text-sm">No quotations yet</p>
                    <Link href="/seller/dashboard" className="btn-primary inline-flex mt-4 text-sm">
                      Browse Products
                    </Link>
                  </td>
                </tr>
              ) : (
                quotations.map((q) => (
                  <tr key={q.id}>
                    <td className="text-sm">{formatDate(q.createdAt)}</td>
                    <td className="text-center text-sm font-medium">{q.items?.length || 0}</td>
                    <td className="text-right font-mono font-semibold">
                      {formatINR(parseFloat(q.totalAmount))}
                    </td>
                    <td className="text-center">
                      <span className={`status-badge ${getStatusColor(q.status)}`}>
                        {q.status}
                      </span>
                    </td>
                    <td className="text-center">
                      <Link
                        href={`/seller/quotations/${q.id}`}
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
