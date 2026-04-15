import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function generateOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");
  return `PO-${year}${month}-${random}`;
}

export const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  ordered: "bg-purple-100 text-purple-700",
  received: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  active: "bg-green-100 text-green-700",
  inactive: "bg-gray-100 text-gray-700",
  discontinued: "bg-red-100 text-red-700",
  low_stock: "bg-orange-100 text-orange-700",
  out_of_stock: "bg-red-100 text-red-700",
  overstock: "bg-blue-100 text-blue-700",
};

export const statusLabels: Record<string, string> = {
  draft: "Rascunho",
  pending: "Pendente",
  approved: "Aprovado",
  ordered: "Pedido Enviado",
  received: "Recebido",
  cancelled: "Cancelado",
  active: "Ativo",
  inactive: "Inativo",
  discontinued: "Descontinuado",
  low_stock: "Estoque Baixo",
  out_of_stock: "Sem Estoque",
  overstock: "Excesso de Estoque",
  in: "Entrada",
  out: "Saída",
  adjustment: "Ajuste",
  purchase: "Compra",
  sale: "Venda",
  return: "Devolução",
  damage: "Avaria",
  transfer: "Transferência",
};
