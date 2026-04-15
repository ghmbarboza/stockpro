import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        user: true,
        items: { include: { product: { include: { category: true } } } },
      },
    });

    if (!order) {
      return Response.json({ error: "Pedido não encontrado" }, { status: 404 });
    }
    return Response.json(order);
  } catch (error) {
    console.error("Failed to fetch order:", error);
    return Response.json({ error: "Erro ao buscar pedido" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) {
      return Response.json({ error: "Pedido não encontrado" }, { status: 404 });
    }

    // Handle receiving: update stock
    if (body.status === "received" && existing.status !== "received") {
      await prisma.$transaction(async (tx) => {
        await tx.purchaseOrder.update({
          where: { id },
          data: { status: "received", receivedDate: new Date() },
        });

        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { currentStock: { increment: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              type: "in",
              quantity: item.quantity,
              reason: "purchase",
              reference: existing.orderNumber,
            },
          });
        }
      });

      const updated = await prisma.purchaseOrder.findUnique({
        where: { id },
        include: { supplier: true, items: { include: { product: true } } },
      });
      return Response.json(updated);
    }

    const order = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        ...(body.status !== undefined && { status: body.status }),
        ...(body.notes !== undefined && { notes: body.notes }),
        ...(body.expectedDate !== undefined && { expectedDate: new Date(body.expectedDate) }),
      },
      include: { supplier: true, items: { include: { product: true } } },
    });

    return Response.json(order);
  } catch (error) {
    console.error("Failed to update order:", error);
    return Response.json({ error: "Erro ao atualizar pedido" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const existing = await prisma.purchaseOrder.findUnique({
      where: { id },
    });

    if (!existing) {
      return Response.json({ error: "Pedido nao encontrado" }, { status: 404 });
    }

    if (existing.status !== "draft") {
      return Response.json(
        { error: "Somente pedidos em rascunho podem ser excluidos" },
        { status: 400 }
      );
    }

    await prisma.purchaseOrder.delete({ where: { id } });

    return Response.json({ message: "Pedido excluido com sucesso" });
  } catch (error) {
    console.error("Failed to delete order:", error);
    return Response.json({ error: "Erro ao excluir pedido" }, { status: 500 });
  }
}
