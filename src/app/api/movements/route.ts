import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const productId = searchParams.get("productId");
    const type = searchParams.get("type");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (productId) {
      where.productId = productId;
    }

    if (type) {
      where.type = type;
    }

    if (dateFrom || dateTo) {
      const dateFilter: { gte?: Date; lte?: Date } = {};
      if (dateFrom) dateFilter.gte = new Date(dateFrom);
      if (dateTo) dateFilter.lte = new Date(dateTo);
      where.createdAt = dateFilter;
    }

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: { product: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.stockMovement.count({ where }),
    ]);

    return Response.json({
      movements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Failed to fetch movements:", error);
    return Response.json(
      { error: "Failed to fetch movements" },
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

    const body = await request.json();
    const { productId, type, quantity, reason } = body;

    if (!productId || !type || quantity === undefined) {
      return Response.json(
        { error: "productId, type, and quantity are required" },
        { status: 400 }
      );
    }

    if (!["in", "out", "adjustment"].includes(type)) {
      return Response.json(
        { error: "Type must be 'in', 'out', or 'adjustment'" },
        { status: 400 }
      );
    }

    const parsedQuantity = parseInt(quantity, 10);
    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return Response.json(
        { error: "Quantity must be a positive integer" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }

    // Calculate stock change
    let stockChange: number;
    if (type === "in") {
      stockChange = parsedQuantity;
    } else if (type === "out") {
      if (product.currentStock < parsedQuantity) {
        return Response.json(
          { error: "Insufficient stock for this movement" },
          { status: 400 }
        );
      }
      stockChange = -parsedQuantity;
    } else {
      // adjustment: can be positive or negative; use the raw value from body
      // For adjustments, allow specifying a signed quantity in adjustmentValue or default to the quantity as an absolute set
      stockChange = body.adjustmentDirection === "decrease"
        ? -parsedQuantity
        : parsedQuantity;
    }

    const [movement] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          productId,
          type,
          quantity: parsedQuantity,
          reason: reason || `Manual ${type} movement`,
        },
        include: { product: true },
      }),
      prisma.product.update({
        where: { id: productId },
        data: { currentStock: { increment: stockChange } },
      }),
    ]);

    // Re-fetch with updated product data
    const movementWithProduct = await prisma.stockMovement.findUnique({
      where: { id: movement.id },
      include: { product: true },
    });

    return Response.json(movementWithProduct, { status: 201 });
  } catch (error) {
    console.error("Failed to create movement:", error);
    return Response.json(
      { error: "Failed to create movement" },
      { status: 500 }
    );
  }
}
