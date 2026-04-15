import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ error: "Category not found" }, { status: 404 });
    }

    if (body.name && body.name !== existing.name) {
      const nameTaken = await prisma.category.findFirst({
        where: {
          name: body.name,
          id: { not: id },
        },
      });
      if (nameTaken) {
        return Response.json(
          { error: "Category with this name already exists" },
          { status: 409 }
        );
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
      },
    });

    return Response.json(category);
  } catch (error) {
    console.error("Failed to update category:", error);
    return Response.json(
      { error: "Failed to update category" },
      { status: 500 }
    );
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

    const existing = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!existing) {
      return Response.json({ error: "Category not found" }, { status: 404 });
    }

    if (existing._count.products > 0) {
      return Response.json(
        {
          error: "Cannot delete category with associated products. Reassign or remove them first.",
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({ where: { id } });

    return Response.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Failed to delete category:", error);
    return Response.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
