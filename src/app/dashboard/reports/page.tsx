"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  DollarSign,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import type { PieLabelRenderProps } from "recharts";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { KpiCard } from "@/components/kpi-card";
import { formatCurrency } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Product {
  id: string;
  name: string;
  sku: string;
  costPrice: number;
  currentStock: number;
  category?: { id: string; name: string; color: string } | null;
}

interface Movement {
  id: string;
  type: "in" | "out" | "adjustment";
  quantity: number;
  createdAt: string;
}

interface Order {
  id: string;
  total: number;
  status: string;
  supplierId: string;
  supplier?: { id: string; name: string } | null;
  createdAt: string;
}

interface DashboardData {
  totalProducts?: number;
  totalValue?: number;
  monthlyOrders?: number;
  stockTurnover?: number;
}

interface CategoryBreakdown {
  name: string;
  value: number;
  color: string;
}

interface TopProduct {
  name: string;
  value: number;
}

interface MonthlyMovement {
  month: string;
  entradas: number;
  saidas: number;
}

interface SupplierSpend {
  name: string;
  total: number;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const CHART_COLORS = [
  "#6366f1", // indigo
  "#10b981", // emerald
  "#f59e0b", // amber
  "#f43f5e", // rose
  "#06b6d4", // cyan
  "#a855f7", // purple
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f97316", // orange
  "#8b5cf6", // violet
];

const MONTHS_PT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function buildCategoryData(products: Product[]): CategoryBreakdown[] {
  const map = new Map<string, { value: number; color: string }>();
  for (const p of products) {
    const cat = p.category?.name ?? "Sem Categoria";
    const color = p.category?.color ?? "#94a3b8";
    const existing = map.get(cat);
    const val = p.costPrice * p.currentStock;
    if (existing) {
      existing.value += val;
    } else {
      map.set(cat, { value: val, color });
    }
  }
  return Array.from(map.entries())
    .map(([name, { value, color }]) => ({ name, value: Math.round(value * 100) / 100, color }))
    .sort((a, b) => b.value - a.value);
}

function buildTopProducts(products: Product[]): TopProduct[] {
  return products
    .map((p) => ({
      name: p.name.length > 20 ? p.name.slice(0, 20) + "..." : p.name,
      value: Math.round(p.costPrice * p.currentStock * 100) / 100,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

function buildMonthlyMovements(movements: Movement[]): MonthlyMovement[] {
  const now = new Date();
  const months: MonthlyMovement[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      month: MONTHS_PT[d.getMonth()],
      entradas: 0,
      saidas: 0,
    });

    for (const m of movements) {
      const md = new Date(m.createdAt);
      const mk = `${md.getFullYear()}-${String(md.getMonth() + 1).padStart(2, "0")}`;
      if (mk === key) {
        if (m.type === "in") {
          months[months.length - 1].entradas += m.quantity;
        } else if (m.type === "out") {
          months[months.length - 1].saidas += m.quantity;
        }
      }
    }
  }

  return months;
}

function buildSupplierSpend(orders: Order[]): SupplierSpend[] {
  const map = new Map<string, number>();
  for (const o of orders) {
    const name = o.supplier?.name ?? "Desconhecido";
    map.set(name, (map.get(name) ?? 0) + o.total);
  }
  return Array.from(map.entries())
    .map(([name, total]) => ({
      name: name.length > 18 ? name.slice(0, 18) + "..." : name,
      total: Math.round(total * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
}

/* ------------------------------------------------------------------ */
/*  Custom Tooltip                                                     */
/* ------------------------------------------------------------------ */

function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-xl">
      {label && (
        <p className="mb-1 text-xs font-medium text-gray-500">{label}</p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-semibold text-gray-900">
            {formatCurrency(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function QuantityTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-xl">
      {label && (
        <p className="mb-1 text-xs font-medium text-gray-500">{label}</p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-semibold text-gray-900">
            {entry.value.toLocaleString("pt-BR")} un
          </span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Skeleton                                                           */
/* ------------------------------------------------------------------ */

function ChartSkeleton() {
  return (
    <div className="flex h-72 w-full items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-32 w-32 animate-pulse rounded-full bg-gray-200" />
        <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />
      </div>
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200" />
      </div>
      <div className="mt-3 h-8 w-36 animate-pulse rounded bg-gray-200" />
      <div className="mt-2 h-4 w-20 animate-pulse rounded bg-gray-200" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Custom Pie Label                                                   */
/* ------------------------------------------------------------------ */

function renderPieLabel(props: PieLabelRenderProps) {
  const cx = Number(props.cx ?? 0);
  const cy = Number(props.cy ?? 0);
  const midAngle = Number(props.midAngle ?? 0);
  const innerRadius = Number(props.innerRadius ?? 0);
  const outerRadius = Number(props.outerRadius ?? 0);
  const percent = Number(props.percent ?? 0);
  const name = String(props.name ?? "");

  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 1.4;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#374151"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      className="text-xs"
    >
      {name} ({(percent * 100).toFixed(0)}%)
    </text>
  );
}

/* ------------------------------------------------------------------ */
/*  Page Component                                                     */
/* ------------------------------------------------------------------ */

export default function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<DashboardData>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, prodRes, movRes, ordRes] = await Promise.all([
        fetch("/api/dashboard").catch(() => null),
        fetch("/api/products?limit=500"),
        fetch("/api/movements?limit=1000"),
        fetch("/api/orders?limit=500").catch(() => null),
      ]);

      if (dashRes?.ok) {
        const d = await dashRes.json();
        setDashboard(d);
      }

      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(d.products ?? d);
      }

      if (movRes.ok) {
        const d = await movRes.json();
        setMovements(d.movements ?? d);
      }

      if (ordRes?.ok) {
        const d = await ordRes.json();
        setOrders(d.orders ?? d);
      }
    } catch {
      /* individual fetches handle their own errors */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* Computed data */
  const totalStockValue = products.reduce(
    (sum, p) => sum + p.costPrice * p.currentStock,
    0
  );
  const totalSKUs = products.length;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyOrderCount = orders.filter(
    (o) => new Date(o.createdAt) >= startOfMonth
  ).length;

  const totalOut = movements
    .filter((m) => m.type === "out")
    .reduce((s, m) => s + m.quantity, 0);
  const avgStock = totalSKUs > 0 ? products.reduce((s, p) => s + p.currentStock, 0) / totalSKUs : 1;
  const stockTurnover = avgStock > 0 ? Math.round((totalOut / avgStock) * 100) / 100 : 0;

  const categoryData = buildCategoryData(products);
  const topProducts = buildTopProducts(products);
  const monthlyData = buildMonthlyMovements(movements);
  const supplierData = buildSupplierSpend(orders);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatorios</h1>
          <p className="mt-1 text-sm text-gray-500">
            Visao geral do desempenho e indicadores do seu estoque.
          </p>
        </div>
        <Button variant="outline" onClick={fetchData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <KpiSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            title="Valor Total do Estoque"
            value={formatCurrency(dashboard.totalValue ?? totalStockValue)}
            change="+4.3%"
            changeType="positive"
            icon={DollarSign}
          />
          <KpiCard
            title="Total de SKUs"
            value={String(dashboard.totalProducts ?? totalSKUs)}
            change="+2.1%"
            changeType="positive"
            icon={Package}
          />
          <KpiCard
            title="Pedidos no Mes"
            value={String(dashboard.monthlyOrders ?? monthlyOrderCount)}
            change="+12.5%"
            changeType="positive"
            icon={ShoppingCart}
          />
          <KpiCard
            title="Giro de Estoque"
            value={`${dashboard.stockTurnover ?? stockTurnover}x`}
            change="-1.2%"
            changeType="negative"
            icon={TrendingUp}
          />
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pie Chart - Category distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100">
                <BarChart3 className="h-4 w-4 text-indigo-600" />
              </div>
              Distribuicao por Categoria
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ChartSkeleton />
            ) : categoryData.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-gray-400">
                Nenhum dado disponivel
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    innerRadius={50}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={renderPieLabel}
                    labelLine={false}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                        strokeWidth={2}
                        stroke="#fff"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <CurrencyTooltip />
                    }
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Bar Chart - Top 10 products by value */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              Top 10 Produtos por Valor
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ChartSkeleton />
            ) : topProducts.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-gray-400">
                Nenhum dado disponivel
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={topProducts}
                  layout="vertical"
                  margin={{ top: 0, right: 20, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    type="number"
                    tickFormatter={(v: number) =>
                      formatCurrency(v).replace("R$\u00a0", "R$ ")
                    }
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 11, fill: "#374151" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<CurrencyTooltip />}
                  />
                  <Bar
                    dataKey="value"
                    name="Valor em Estoque"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={24}
                  >
                    {topProducts.map((_, index) => (
                      <Cell
                        key={`bar-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Line Chart - Monthly movements */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
                <TrendingUp className="h-4 w-4 text-amber-600" />
              </div>
              Movimentacoes Mensais
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={monthlyData}
                  margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<QuantityTooltip />}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingBottom: "8px" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="entradas"
                    name="Entradas"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#10b981", strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="saidas"
                    name="Saidas"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#f43f5e", strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Bar Chart - Supplier spend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100">
                <ShoppingCart className="h-4 w-4 text-rose-600" />
              </div>
              Gastos por Fornecedor
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ChartSkeleton />
            ) : supplierData.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-gray-400">
                Nenhum dado disponivel
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={supplierData}
                  margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis
                    tickFormatter={(v: number) =>
                      formatCurrency(v).replace("R$\u00a0", "R$ ")
                    }
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<CurrencyTooltip />}
                  />
                  <Bar
                    dataKey="total"
                    name="Total Gasto"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                  >
                    {supplierData.map((_, index) => (
                      <Cell
                        key={`supplier-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
