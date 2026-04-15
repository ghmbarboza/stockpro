import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        products: { orderBy: { name: "asc" } },
        purchaseOrders: {
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { items: { include: { product: true } } },
        },
      },
    });

    if (!supplier) {
      return Response.json({ error: "Fornecedor não encontrado" }, { status: 404 });
    }
    return Response.json(supplier);
  } catch (error) {
    console.error("Failed to fetch supplier:", error);
    return Response.json({ error: "Erro ao buscar fornecedor" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ error: "Fornecedor não encontrado" }, { status: 404 });
    }

    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.email !== undefined && { email: body.email }),
        ...(body.phone !== undefined && { phone: body.phone }),
        ...(body.address !== undefined && { address: body.address }),
        ...(body.city !== undefined && { city: body.city }),
        ...(body.state !== undefined && { state: body.state }),
        ...(body.country !== undefined && { country: body.country }),
        ...(body.cnpj !== undefined && { cnpj: body.cnpj }),
        ...(body.rating !== undefined && { rating: parseInt(body.rating, 10) }),
        ...(body.status !== undefined && { status: body.status }),
      },
    });

    return Response.json(supplier);
  } catch (error) {
    console.error("Failed to update supplier:", error);
    return Response.json({ error: "Erro ao atualizar fornecedor" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.supplier.findUnique({
      where: { id },
      include: { _count: { select: { products: true, purchaseOrders: true } } },
    });

    if (!existing) {
      return Response.json({ error: "Fornecedor não encontrado" }, { status: 404 });
    }

    if (existing._count.products > 0 || existing._count.purchaseOrders > 0) {
      return Response.json(
        { error: "Não é possível excluir fornecedor com produtos ou pedidos associados" },
        { status: 400 }
      );
    }

    await prisma.supplier.delete({ where: { id } });
    return Response.json({ message: "Fornecedor excluído" });
  } catch (error) {
    console.error("Failed to delete supplier:", error);
    return Response.json({ error: "Erro ao excluir fornecedor" }, { status: 500 });
  }
}
