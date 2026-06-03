"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle, XCircle, Package2, Loader2 } from "lucide-react";
import { formatDate, getStatusColor, capitalize } from "@/lib/utils";
import { formatINR } from "@/lib/units";
import { UNIT_SHORT, fromBaseUnit } from "@/lib/units";
import type { SupportedUnit } from "@/lib/units";

export default function AdminQuotationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [quotation, setQuotation] = useState<any>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetch(`/api/quotations/${params.id}`)
      .then((r) => r.json())
      .then((data) => {
        setQuotation(data.quotation);
        setAdminNotes(data.quotation?.adminNotes || "");
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  async function updateStatus(status: string) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/quotations/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNotes }),
      });
      const data = await res.json();
      if (res.ok) {
        setQuotation((prev: any) => ({ ...prev, status: data.quotation.status }));
      }
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!quotation) return <p className="text-muted-foreground">Quotation not found</p>;

  return (
    <div className="max-w-4xl animate-fade-in space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/quotations" className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">Quotation Details</h1>
            <span className={`status-badge ${getStatusColor(quotation.status)}`}>
              {quotation.status}
            </span>
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">
            From {quotation.user?.name} • {formatDate(quotation.createdAt)}
          </p>
        </div>
      </div>

      {/* Seller Info */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="font-semibold mb-4">Seller Information</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Name</p>
            <p className="font-medium">{quotation.user?.name}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Email</p>
            <p className="font-medium">{quotation.user?.email}</p>
          </div>
          {quotation.notes && (
            <div className="col-span-2">
              <p className="text-muted-foreground">Notes from Seller</p>
              <p className="font-medium">{quotation.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Order Items */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border/50">
          <h2 className="font-semibold">Order Items</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Both ordered and base quantities shown for conversion verification
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left">Product</th>
                <th className="text-right">Ordered Qty</th>
                <th className="text-right">Base Qty (stored unit)</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Line Total</th>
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
                    <div className="text-xs text-muted-foreground">
                      Base unit: {item.product?.baseUnit}
                    </div>
                  </td>
                  <td className="text-right font-mono">
                    <span className="text-foreground font-semibold">
                      {parseFloat(item.orderedQuantity).toLocaleString("en-IN")}
                    </span>
                    <span className="text-muted-foreground ml-1">{item.orderedUnit}</span>
                  </td>
                  <td className="text-right font-mono text-muted-foreground">
                    {parseFloat(item.baseQuantity).toLocaleString("en-IN")} {item.product?.baseUnit}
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
                <td colSpan={4} className="text-right font-semibold px-4 py-3">Grand Total</td>
                <td className="text-right font-bold text-lg px-4 py-3 text-primary font-mono">
                  {formatINR(parseFloat(quotation.totalAmount))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Admin Actions */}
      {quotation.status === "pending" && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold">Admin Actions</h2>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="admin-notes">Admin Notes (optional)</label>
            <textarea
              id="admin-notes"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={3}
              placeholder="Add notes about this quotation..."
              className="input-field resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              id="approve-btn"
              onClick={() => updateStatus("approved")}
              disabled={updating}
              className="btn-primary flex-1 bg-green-600/80 hover:bg-green-600"
            >
              {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle className="w-4 h-4" /> Approve</>}
            </button>
            <button
              id="reject-btn"
              onClick={() => updateStatus("rejected")}
              disabled={updating}
              className="btn-destructive flex-1"
            >
              {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <><XCircle className="w-4 h-4" /> Reject</>}
            </button>
          </div>
        </div>
      )}

      {quotation.status === "approved" && (
        <div className="glass-card rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Mark as Fulfilled</h2>
          <button
            id="fulfill-btn"
            onClick={() => updateStatus("fulfilled")}
            disabled={updating}
            className="btn-primary"
          >
            {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Mark Fulfilled"}
          </button>
        </div>
      )}

      {quotation.adminNotes && (
        <div className="glass-card rounded-2xl p-6">
          <h2 className="font-semibold mb-2">Admin Notes</h2>
          <p className="text-sm text-muted-foreground">{quotation.adminNotes}</p>
        </div>
      )}
    </div>
  );
}
