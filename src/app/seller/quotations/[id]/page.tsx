"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { formatDate, getStatusColor } from "@/lib/utils";
import { formatINR } from "@/lib/units";
import { toBaseUnit } from "@/lib/units";
import type { SupportedUnit } from "@/lib/units";

export default function SellerQuotationDetailPage() {
  const params = useParams<{ id: string }>();
  const [quotation, setQuotation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/quotations/${params.id}`)
      .then((r) => r.json())
      .then((data) => setQuotation(data.quotation))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!quotation) return <p className="text-muted-foreground">Quotation not found</p>;

  return (
    <div className="max-w-3xl animate-fade-in space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/seller/quotations" className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">Quotation Details</h1>
            <span className={`status-badge ${getStatusColor(quotation.status)}`}>
              {quotation.status}
            </span>
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">Placed {formatDate(quotation.createdAt)}</p>
        </div>
      </div>

      {/* Items */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border/50">
          <h2 className="font-semibold">Ordered Items</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left">Product</th>
                <th className="text-right">Ordered</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {quotation.items?.map((item: any) => (
                <tr key={item.id}>
                  <td>
                    <div className="font-medium">{item.product?.name}</div>
                    {item.product?.sku && (
                      <div className="text-xs text-muted-foreground font-mono">{item.product.sku}</div>
                    )}
                  </td>
                  <td className="text-right font-mono">
                    {parseFloat(item.orderedQuantity).toLocaleString("en-IN")} {item.orderedUnit}
                  </td>
                  <td className="text-right font-mono text-sm">
                    {formatINR(parseFloat(item.unitPrice))}/{item.orderedUnit}
                  </td>
                  <td className="text-right font-mono font-semibold">
                    {formatINR(parseFloat(item.totalPrice))}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border bg-secondary/20">
                <td colSpan={3} className="text-right font-semibold px-4 py-3">Total</td>
                <td className="text-right font-bold text-xl px-4 py-3 text-primary font-mono">
                  {formatINR(parseFloat(quotation.totalAmount))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Notes */}
      {(quotation.notes || quotation.adminNotes) && (
        <div className="glass-card rounded-2xl p-6 space-y-3">
          {quotation.notes && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Your Notes</p>
              <p className="text-sm mt-1">{quotation.notes}</p>
            </div>
          )}
          {quotation.adminNotes && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Admin Response</p>
              <p className="text-sm mt-1">{quotation.adminNotes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
