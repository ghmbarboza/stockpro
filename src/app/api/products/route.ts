import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const search = searchParams.get("search") || "";
    const categoryId = searchParams.get("categoryId");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;
    if (status) where.status = status;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true, supplier: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return Response.json({
      products,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return Response.json({ error: "Erro ao buscar produtos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, categoryId, supplierId, costPrice, unitPrice, currentStock, minStock, maxStock, unit, location, status } = body;

    if (!name) {
      return Response.json({ error: "Nome é obrigatório" }, { status: 400 });
    }

    let sku = body.sku;
    if (!sku) {
      const prefix = name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
      sku = `${prefix}-${random}`;
    }

    const existingSku = await prisma.product.findUnique({ where: { sku } });
    if (existingSku) {
      return Response.json({ error: "SKU já existe" }, { status: 409 });
    }

    const product = await prisma.product.create({
      data: {
        name,
        sku,
        description,
        categoryId: categoryId || undefined,
        supplierId: supplierId || undefined,
        costPrice: costPrice ? parseFloat(costPrice) : 0,
        unitPrice: unitPrice ? parseFloat(unitPrice) : 0,
        currentStock: currentStock ? parseInt(currentStock, 10) : 0,
        minStock: minStock ? parseInt(minStock, 10) : 10,
        maxStock: maxStock ? parseInt(maxStock, 10) : 1000,
        unit: unit || "un",
        location: location || undefined,
        status: status || "active",
      },
      include: { category: true, supplier: true },
    });

    return Response.json(product, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return Response.json({ error: "Erro ao criar produto" }, { status: 500 });
  }
}
