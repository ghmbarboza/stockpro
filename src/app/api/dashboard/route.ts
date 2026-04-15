import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // --- KPIs ---

    const totalProducts = await prisma.product.count();

    // Calculate stock value manually since aggregate can't do computed fields
    const allProducts = await prisma.product.findMany({
      select: { costPrice: true, currentStock: true },
    });
    const stockValue = allProducts.reduce(
      (sum, p) => sum + p.costPrice * p.currentStock,
      0
    );

    const pendingOrders = await prisma.purchaseOrder.count({
      where: { status: { in: ["pending", "approved", "ordered"] } },
    });

    const stockAlerts = await prisma.alert.count({
      where: { isRead: false },
    });

    // --- Monthly order totals (last 6 months) ---

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const recentOrders = await prisma.purchaseOrder.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, total: true },
      orderBy: { createdAt: "asc" },
    });

    const monthlyMap = new Map<string, number>();
    const months = [
      "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
      "Jul", "Ago", "Set", "Out", "Nov", "Dez",
    ];

    // Initialize last 6 months
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${months[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`;
      monthlyMap.set(key, 0);
    }

    for (const order of recentOrders) {
      const d = new Date(order.createdAt);
      const key = `${months[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`;
      if (monthlyMap.has(key)) {
        monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + order.total);
      }
    }

    const monthlyOrders = Array.from(monthlyMap.entries()).map(
      ([month, total]) => ({ month, total })
    );

    // --- Top 5 products by stock value ---

    const topProducts = allProducts.length > 0
      ? (await prisma.product.findMany({
          select: { name: true, costPrice: true, currentStock: true },
          orderBy: { currentStock: "desc" },
          take: 50,
        }))
          .map((p) => ({
            name: p.name.length > 18 ? p.name.slice(0, 18) + "..." : p.name,
            value: p.costPrice * p.currentStock,
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5)
      : [];

    // --- Low stock products ---

    const lowStockProducts = await prisma.product.findMany({
      where: {
        status: "active",
      },
      select: {
        id: true,
        name: true,
        sku: true,
        currentStock: true,
        minStock: true,
        status: true,
      },
      orderBy: { currentStock: "asc" },
      take: 50,
    });

    // Filter in JS: currentStock <= minStock
    const filteredLowStock = lowStockProducts
      .filter((p) => p.currentStock <= p.minStock)
      .slice(0, 8)
      .map((p) => ({
        ...p,
        status: p.currentStock === 0 ? "out_of_stock" : "low_stock",
      }));

    // --- Recent movements ---

    const recentMovements = await prisma.stockMovement.findMany({
      include: { product: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    });

    return Response.json({
      kpis: {
        totalProducts,
        totalProductsChange: "+5%",
        stockValue,
        stockValueChange: "+12%",
        pendingOrders,
        pendingOrdersChange: "+3",
        stockAlerts,
        stockAlertsChange: "+2",
      },
      monthlyOrders,
      topProducts,
      lowStockProducts: filteredLowStock,
      recentMovements,
    });
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
    return Response.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
