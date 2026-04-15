"use client";

import { useEffect, useState } from "react";
import {
  Package,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { formatCurrency, formatDate, statusLabels } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DashboardKpi {
  totalProducts: number;
  totalProductsChange: string;
  stockValue: number;
  stockValueChange: string;
  pendingOrders: number;
  pendingOrdersChange: string;
  stockAlerts: number;
  stockAlertsChange: string;
}

interface MonthlyOrderTotal {
  month: string;
  total: number;
}

interface TopProduct {
  name: string;
  value: number;
}

interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minStock: number;
  status: string;
}

interface RecentMovement {
  id: string;
  createdAt: string;
  product: { name: string };
  type: string;
  quantity: number;
  reason: string;
}

interface DashboardData {
  kpis: DashboardKpi;
  monthlyOrders: MonthlyOrderTotal[];
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  recentMovements: RecentMovement[];
}

// ---------------------------------------------------------------------------
// Skeleton helpers
// ---------------------------------------------------------------------------

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-gray-200 ${className ?? ""}`}
    />
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-24" />
        <SkeletonBlock className="h-10 w-10 rounded-full" />
      </div>
      <SkeletonBlock className="mt-3 h-8 w-32" />
      <SkeletonBlock className="mt-2 h-4 w-28" />
    </div>
  );
}

function ChartSkeleton() {
  return (
    <Card>
      <CardHeader>
        <SkeletonBlock className="h-5 w-48" />
      </CardHeader>
      <CardContent>
        <SkeletonBlock className="h-72 w-full" />
      </CardContent>
    </Card>
  );
}

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Card>
      <CardHeader>
        <SkeletonBlock className="h-5 w-48" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonBlock key={i} className="h-10 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Custom tooltip for charts
// ---------------------------------------------------------------------------

function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-2 shadow-md">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="text-sm font-bold text-gray-900">
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok) throw new Error("Falha ao carregar dados do dashboard");
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Erro desconhecido"
        );
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  // -------------------------------------------------------------------------
  // Loading state
  // -------------------------------------------------------------------------
  if (loading) {
    return (
      <div className="space-y-6">
        {/* KPI row */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <KpiSkeleton key={i} />
          ))}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>

        {/* Tables row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <TableSkeleton />
          <TableSkeleton />
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Error state
  // -------------------------------------------------------------------------
  if (error || !data) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4">
        <AlertTriangle className="h-12 w-12 text-red-400" />
        <p className="text-lg font-medium text-gray-700">
          {error ?? "Nenhum dado disponível"}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const { kpis, monthlyOrders, topProducts, lowStockProducts, recentMovements } =
    data;

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Visão geral do seu estoque e operações
        </p>
      </div>

      {/* KPI cards -------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Produtos"
          value={String(kpis.totalProducts)}
          change={kpis.totalProductsChange}
          changeType="positive"
          icon={Package}
        />
        <KpiCard
          title="Valor em Estoque"
          value={formatCurrency(kpis.stockValue)}
          change={kpis.stockValueChange}
          changeType="positive"
          icon={DollarSign}
        />
        <KpiCard
          title="Pedidos Pendentes"
          value={String(kpis.pendingOrders)}
          change={kpis.pendingOrdersChange}
          changeType="negative"
          icon={ShoppingCart}
        />
        <KpiCard
          title="Alertas de Estoque"
          value={String(kpis.stockAlerts)}
          change={kpis.stockAlertsChange}
          changeType="negative"
          icon={AlertTriangle}
        />
      </div>

      {/* Charts ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Area chart – monthly purchase order totals */}
        <Card>
          <CardHeader>
            <CardTitle>Pedidos de Compra (Últimos 6 meses)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={monthlyOrders}
                  margin={{ top: 4, right: 12, left: 12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="colorTotal"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#6366f1"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="100%"
                        stopColor="#6366f1"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e5e7eb"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) =>
                      `R$ ${(v / 1000).toFixed(0)}k`
                    }
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#colorTotal)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Bar chart – top 5 products by stock value */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Produtos por Valor em Estoque</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topProducts}
                  margin={{ top: 4, right: 12, left: 12, bottom: 0 }}
                  layout="vertical"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e5e7eb"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) =>
                      `R$ ${(v / 1000).toFixed(0)}k`
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={110}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar
                    dataKey="value"
                    fill="#6366f1"
                    radius={[0, 6, 6, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tables ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Low stock products */}
        <Card>
          <CardHeader>
            <CardTitle>Produtos com Estoque Baixo</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Nenhum produto com estoque baixo
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Estoque</TableHead>
                    <TableHead className="text-right">Mínimo</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium text-gray-900">
                        {product.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-gray-500">
                        {product.sku}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-red-600">
                        {product.currentStock}
                      </TableCell>
                      <TableCell className="text-right text-gray-500">
                        {product.minStock}
                      </TableCell>
                      <TableCell>
                        <Badge variant={product.status}>
                          {statusLabels[product.status] ?? product.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent movements */}
        <Card>
          <CardHeader>
            <CardTitle>Movimentações Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {recentMovements.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Nenhuma movimentação recente
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Qtd</TableHead>
                    <TableHead>Motivo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentMovements.map((mov) => (
                    <TableRow key={mov.id}>
                      <TableCell className="whitespace-nowrap text-gray-500">
                        {formatDate(mov.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium text-gray-900">
                        {mov.product.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant={mov.type}>
                          {statusLabels[mov.type] ?? mov.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        <span
                          className={
                            mov.type === "in"
                              ? "text-green-600"
                              : mov.type === "out"
                              ? "text-red-600"
                              : "text-gray-700"
                          }
                        >
                          {mov.type === "in" ? "+" : mov.type === "out" ? "-" : ""}
                          {mov.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-gray-500">
                        {statusLabels[mov.reason] ?? mov.reason}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
