import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const status = searchParams.get("status");
    const search = searchParams.get("search") || "";

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { supplier: { name: { contains: search } } },
      ];
    }

    const orders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: true,
        user: true,
        items: { include: { product: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json({ orders });
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return Response.json({ error: "Erro ao buscar pedidos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await request.json();
    const { supplierId, items, notes, expectedDate } = body;

    if (!supplierId || !items?.length) {
      return Response.json({ error: "Fornecedor e itens são obrigatórios" }, { status: 400 });
    }

    // Generate order number
    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prefix = `PO-${yearMonth}-`;
    const lastOrder = await prisma.purchaseOrder.findFirst({
      where: { orderNumber: { startsWith: prefix } },
      orderBy: { orderNumber: "desc" },
    });

    let seq = 1;
    if (lastOrder) {
      const last = parseInt(lastOrder.orderNumber.replace(prefix, ""), 10);
      if (!isNaN(last)) seq = last + 1;
    }
    const orderNumber = `${prefix}${String(seq).padStart(4, "0")}`;

    let subtotal = 0;
    const orderItems: { productId: string; quantity: number; unitPrice: number; total: number }[] = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        return Response.json({ error: `Produto não encontrado: ${item.productId}` }, { status: 404 });
      }

      const unitPrice = item.unitPrice ? parseFloat(item.unitPrice) : product.costPrice;
      const quantity = parseInt(item.quantity, 10);
      const total = unitPrice * quantity;
      subtotal += total;
      orderItems.push({ productId: item.productId, quantity, unitPrice, total });
    }

    const tax = subtotal * 0.1;
    const grandTotal = subtotal + tax;

    const order = await prisma.purchaseOrder.create({
      data: {
        orderNumber,
        supplierId,
        userId: session.user.id,
        status: "draft",
        subtotal,
        tax,
        total: grandTotal,
        notes,
        expectedDate: expectedDate ? new Date(expectedDate) : undefined,
        items: { create: orderItems },
      },
      include: { supplier: true, items: { include: { product: true } } },
    });

    return Response.json(order, { status: 201 });
  } catch (error) {
    console.error("Failed to create order:", error);
    return Response.json({ error: "Erro ao criar pedido" }, { status: 500 });
  }
}
