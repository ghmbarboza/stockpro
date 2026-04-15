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

    const existing = await prisma.alert.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ error: "Alert not found" }, { status: 404 });
    }

    const alert = await prisma.alert.update({
      where: { id },
      data: { isRead: true },
      include: { product: true },
    });

    return Response.json(alert);
  } catch (error) {
    console.error("Failed to update alert:", error);
    return Response.json(
      { error: "Failed to update alert" },
      { status: 500 }
    );
  }
}
