"use client";

import { usePathname } from "next/navigation";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface HeaderProps {
  notificationCount?: number;
  userInitials: string;
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/products": "Produtos",
  "/dashboard/suppliers": "Fornecedores",
  "/dashboard/orders": "Pedidos de Compra",
  "/dashboard/movements": "Movimentações",
  "/dashboard/alerts": "Alertas",
  "/dashboard/reports": "Relatórios",
};

function getPageTitle(pathname: string): string {
  // Exact match first
  if (pageTitles[pathname]) return pageTitles[pathname];

  // Check parent paths for nested routes (e.g. /dashboard/products/123)
  const segments = pathname.split("/");
  while (segments.length > 1) {
    segments.pop();
    const parent = segments.join("/");
    if (pageTitles[parent]) return pageTitles[parent];
  }

  return "Dashboard";
}

export function Header({ notificationCount = 0, userInitials }: HeaderProps) {
  const pathname = usePathname();
  const title = getPageTitle(pathname);

  return (
    <header className="fixed top-0 right-0 left-64 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      {/* Page title */}
      <h1 className="text-lg font-semibold text-gray-900">{title}</h1>

      {/* Search */}
      <div className="flex max-w-md flex-1 items-center justify-center px-8">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar produtos, fornecedores..."
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-10 pr-4 text-sm text-gray-700 placeholder-gray-400 transition-colors focus:border-indigo-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {/* Right side actions */}
      <div className="flex items-center gap-4">
        {/* Notification bell */}
        <button
          type="button"
          className="relative rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <Bell className="h-5 w-5" />
          {notificationCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
              {notificationCount > 99 ? "99+" : notificationCount}
            </span>
          )}
        </button>

        {/* User avatar */}
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
          {userInitials}
        </div>
      </div>
    </header>
  );
}
