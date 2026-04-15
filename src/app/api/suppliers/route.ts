import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }

    if (status) where.status = status;

    const suppliers = await prisma.supplier.findMany({
      where,
      include: { _count: { select: { products: true, purchaseOrders: true } } },
      orderBy: { name: "asc" },
    });

    return Response.json({ suppliers });
  } catch (error) {
    console.error("Failed to fetch suppliers:", error);
    return Response.json({ error: "Erro ao buscar fornecedores" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, phone, address, city, state, country, cnpj, rating, status } = body;

    if (!name) {
      return Response.json({ error: "Nome é obrigatório" }, { status: 400 });
    }

    const supplier = await prisma.supplier.create({
      data: {
        name,
        email,
        phone,
        address,
        city,
        state,
        country,
        cnpj,
        rating: rating ? parseInt(rating, 10) : 5,
        status: status || "active",
      },
    });

    return Response.json(supplier, { status: 201 });
  } catch (error) {
    console.error("Failed to create supplier:", error);
    return Response.json({ error: "Erro ao criar fornecedor" }, { status: 500 });
  }
}
