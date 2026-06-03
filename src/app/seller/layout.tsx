import { auth } from "@/auth";
import { redirect } from "next/navigation";
import SellerSidebar from "@/components/seller/SellerSidebar";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Seller Portal | AasaMedChem" };

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <SellerSidebar />
      <main className="flex-1 overflow-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
