import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const unreadOnly = searchParams.get("unread") === "true";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const skip = (page - 1) * limit;

    const where = unreadOnly ? { isRead: false } : {};

    const [alerts, total] = await Promise.all([
      prisma.alert.findMany({
        where,
        include: { product: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.alert.count({ where }),
    ]);

    return Response.json({
      alerts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Failed to fetch alerts:", error);
    return Response.json(
      { error: "Failed to fetch alerts" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Scan all active products for low stock / out of stock conditions
    const products = await prisma.product.findMany({
      where: { status: "active" },
    });

    const alertsToCreate: {
      productId: string;
      type: string;
      message: string;
    }[] = [];

    for (const product of products) {
      if (product.currentStock === 0) {
        // Check if there's already an unread out_of_stock alert for this product
        const existingAlert = await prisma.alert.findFirst({
          where: {
            productId: product.id,
            type: "out_of_stock",
            isRead: false,
          },
        });

        if (!existingAlert) {
          alertsToCreate.push({
            productId: product.id,
            type: "out_of_stock",
            message: `${product.name} (${product.sku}) is out of stock.`,
          });
        }
      } else if (product.currentStock <= product.minStock) {
        // Check if there's already an unread low_stock alert for this product
        const existingAlert = await prisma.alert.findFirst({
          where: {
            productId: product.id,
            type: "low_stock",
            isRead: false,
          },
        });

        if (!existingAlert) {
          alertsToCreate.push({
            productId: product.id,
            type: "low_stock",
            message: `${product.name} (${product.sku}) is low on stock. Current: ${product.currentStock}, Minimum: ${product.minStock}.`,
          });
        }
      }
    }

    let createdAlerts: Awaited<ReturnType<typeof prisma.alert.findMany>> = [];

    if (alertsToCreate.length > 0) {
      await prisma.alert.createMany({ data: alertsToCreate });

      createdAlerts = await prisma.alert.findMany({
        where: {
          productId: { in: alertsToCreate.map((a) => a.productId) },
          isRead: false,
        },
        include: { product: true },
        orderBy: { createdAt: "desc" },
      });
    }

    return Response.json({
      message: `Generated ${alertsToCreate.length} new alert(s)`,
      alertsCreated: alertsToCreate.length,
      alerts: createdAlerts,
    });
  } catch (error) {
    console.error("Failed to generate alerts:", error);
    return Response.json(
      { error: "Failed to generate alerts" },
      { status: 500 }
    );
  }
}
