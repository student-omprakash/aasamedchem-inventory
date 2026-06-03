"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  FlaskConical,
  LayoutDashboard,
  ShoppingCart,
  Package,
  ClipboardList,
  LogOut,
  ChevronRight,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/seller/dashboard", label: "Browse Products", icon: Package },
  { href: "/seller/cart", label: "My Cart", icon: ShoppingCart },
  { href: "/seller/quotations", label: "My Quotations", icon: ClipboardList },
];

export default function SellerSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-shrink-0 h-screen sticky top-0 flex flex-col border-r border-sidebar-border bg-sidebar-bg/80 backdrop-blur-xl">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-bold text-sm">AasaMedChem</div>
            <div className="text-xs text-muted-foreground">Seller Portal</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn("sidebar-link group", active && "active")}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="w-3 h-3 opacity-50" />}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <button
          id="seller-logout-btn"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-400/10"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
