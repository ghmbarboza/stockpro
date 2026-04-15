import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        supplier: true,
        stockMovements: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    if (!product) {
      return Response.json({ error: "Produto não encontrado" }, { status: 404 });
    }
    return Response.json(product);
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return Response.json({ error: "Erro ao buscar produto" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ error: "Produto não encontrado" }, { status: 404 });
    }

    if (body.sku && body.sku !== existing.sku) {
      const skuTaken = await prisma.product.findUnique({ where: { sku: body.sku } });
      if (skuTaken) {
        return Response.json({ error: "SKU já existe" }, { status: 409 });
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.sku !== undefined && { sku: body.sku }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.categoryId !== undefined && { categoryId: body.categoryId || null }),
        ...(body.supplierId !== undefined && { supplierId: body.supplierId || null }),
        ...(body.costPrice !== undefined && { costPrice: parseFloat(body.costPrice) }),
        ...(body.unitPrice !== undefined && { unitPrice: parseFloat(body.unitPrice) }),
        ...(body.currentStock !== undefined && { currentStock: parseInt(body.currentStock, 10) }),
        ...(body.minStock !== undefined && { minStock: parseInt(body.minStock, 10) }),
        ...(body.maxStock !== undefined && { maxStock: parseInt(body.maxStock, 10) }),
        ...(body.unit !== undefined && { unit: body.unit }),
        ...(body.location !== undefined && { location: body.location }),
        ...(body.status !== undefined && { status: body.status }),
      },
      include: { category: true, supplier: true },
    });

    return Response.json(product);
  } catch (error) {
    console.error("Failed to update product:", error);
    return Response.json({ error: "Erro ao atualizar produto" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ error: "Produto não encontrado" }, { status: 404 });
    }

    await prisma.product.delete({ where: { id } });
    return Response.json({ message: "Produto excluído" });
  } catch (error) {
    console.error("Failed to delete product:", error);
    return Response.json({ error: "Erro ao excluir produto" }, { status: 500 });
  }
}
