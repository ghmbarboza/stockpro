"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle,
  XCircle,
  PackageCheck,
  Pencil,
  ShoppingCart,
  CalendarDays,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalFooter,
} from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import {
  formatCurrency,
  formatDate,
  statusLabels,
} from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Supplier {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  costPrice: number;
  currentStock: number;
  unit: string;
}

interface PurchaseOrder {
  id: string;
  orderNumber: string;
  status: string;
  supplierId: string;
  supplier: Supplier;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  notes: string | null;
  expectedDate: string | null;
  receivedDate: string | null;
  createdAt: string;
  updatedAt: string;
  items: {
    id: string;
    productId: string;
    product: { id: string; name: string; sku: string };
    quantity: number;
    unitPrice: number;
    total: number;
    receivedQty: number;
  }[];
}

interface LineItem {
  key: string; // local key for React
  productId: string;
  quantity: number;
  unitPrice: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_TABS = [
  { value: "", label: "Todos" },
  { value: "draft", label: "Rascunho" },
  { value: "pending", label: "Pendente" },
  { value: "approved", label: "Aprovado" },
  { value: "ordered", label: "Pedido Enviado" },
  { value: "received", label: "Recebido" },
  { value: "cancelled", label: "Cancelado" },
] as const;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function OrdersPage() {
  const { toast } = useToast();

  // Data state
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [statusFilter, setStatusFilter] = useState("");

  // Expanded row
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PurchaseOrder | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState<PurchaseOrder | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [formSupplierId, setFormSupplierId] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formExpectedDate, setFormExpectedDate] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([]);

  // -------------------------------------------------------------------
  // Data fetching
  // -------------------------------------------------------------------

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      params.set("limit", "100");

      const res = await fetch(`/api/orders?${params.toString()}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOrders(data.orders || []);
    } catch {
      toast("Erro ao carregar pedidos", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  const fetchSuppliers = useCallback(async () => {
    try {
      const res = await fetch("/api/suppliers?limit=200");
      if (!res.ok) return;
      const data = await res.json();
      setSuppliers(
        (data.suppliers || []).map((s: Supplier) => ({
          id: s.id,
          name: s.name,
        }))
      );
    } catch {
      /* silently fail */
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products?limit=500");
      if (!res.ok) return;
      const data = await res.json();
      setProducts(
        (data.products || []).map(
          (p: Product) => ({
            id: p.id,
            name: p.name,
            sku: p.sku,
            costPrice: p.costPrice,
            currentStock: p.currentStock,
            unit: p.unit,
          })
        )
      );
    } catch {
      /* silently fail */
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    fetchSuppliers();
    fetchProducts();
  }, [fetchSuppliers, fetchProducts]);

  // -------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------

  function newLineKey() {
    return crypto.randomUUID();
  }

  function calcLineTotal(item: LineItem) {
    return item.quantity * item.unitPrice;
  }

  function calcGrandTotal(items: LineItem[]) {
    return items.reduce((sum, it) => sum + calcLineTotal(it), 0);
  }

  // -------------------------------------------------------------------
  // Form open / close
  // -------------------------------------------------------------------

  function openCreateForm() {
    setEditingOrder(null);
    setFormSupplierId("");
    setFormNotes("");
    setFormExpectedDate("");
    setLineItems([{ key: newLineKey(), productId: "", quantity: 1, unitPrice: 0 }]);
    setFormOpen(true);
  }

  function openEditForm(order: PurchaseOrder) {
    setEditingOrder(order);
    setFormSupplierId(order.supplierId);
    setFormNotes(order.notes || "");
    setFormExpectedDate(
      order.expectedDate
        ? new Date(order.expectedDate).toISOString().split("T")[0]
        : ""
    );
    setLineItems(
      order.items.map((it) => ({
        key: newLineKey(),
        productId: it.productId,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      }))
    );
    setFormOpen(true);
  }

  // -------------------------------------------------------------------
  // Line item manipulation
  // -------------------------------------------------------------------

  function addLineItem() {
    setLineItems((prev) => [
      ...prev,
      { key: newLineKey(), productId: "", quantity: 1, unitPrice: 0 },
    ]);
  }

  function removeLineItem(key: string) {
    setLineItems((prev) => prev.filter((li) => li.key !== key));
  }

  function updateLineItem(key: string, field: keyof LineItem, value: string | number) {
    setLineItems((prev) =>
      prev.map((li) => {
        if (li.key !== key) return li;
        const updated = { ...li, [field]: value };

        // Auto-fill unitPrice from product costPrice when selecting product
        if (field === "productId") {
          const product = products.find((p) => p.id === value);
          if (product) {
            updated.unitPrice = product.costPrice;
          }
        }

        return updated;
      })
    );
  }

  // -------------------------------------------------------------------
  // Submit create/edit
  // -------------------------------------------------------------------

  async function handleSubmit() {
    if (!formSupplierId) {
      toast("Selecione um fornecedor", "error");
      return;
    }

    const validItems = lineItems.filter((li) => li.productId && li.quantity > 0);
    if (validItems.length === 0) {
      toast("Adicione pelo menos um item ao pedido", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        supplierId: formSupplierId,
        notes: formNotes.trim() || null,
        expectedDate: formExpectedDate || null,
        items: validItems.map((li) => ({
          productId: li.productId,
          quantity: li.quantity,
          unitPrice: li.unitPrice,
        })),
      };

      let res: Response;
      if (editingOrder) {
        res = await fetch(`/api/orders/${editingOrder.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Erro ao salvar pedido");
      }

      toast(
        editingOrder
          ? "Pedido atualizado com sucesso"
          : "Pedido criado com sucesso",
        "success"
      );
      setFormOpen(false);
      fetchOrders();
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao salvar pedido",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  // -------------------------------------------------------------------
  // Status transitions
  // -------------------------------------------------------------------

  async function changeStatus(orderId: string, newStatus: string) {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Erro ao atualizar status");
      }

      const label = statusLabels[newStatus] || newStatus;
      toast(`Status alterado para "${label}"`, "success");
      fetchOrders();
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao atualizar status",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  // -------------------------------------------------------------------
  // Delete
  // -------------------------------------------------------------------

  function openDeleteConfirm(order: PurchaseOrder) {
    setDeletingOrder(order);
    setDeleteModalOpen(true);
  }

  async function handleDelete() {
    if (!deletingOrder) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/orders/${deletingOrder.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Erro ao excluir pedido");
      }
      toast("Pedido excluido com sucesso", "success");
      setDeleteModalOpen(false);
      setDeletingOrder(null);
      fetchOrders();
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao excluir pedido",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  // -------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------

  function renderActions(order: PurchaseOrder) {
    const buttons: React.ReactNode[] = [];

    if (order.status === "draft") {
      buttons.push(
        <Button
          key="edit"
          variant="ghost"
          size="sm"
          onClick={() => openEditForm(order)}
          title="Editar"
        >
          <Pencil className="h-4 w-4" />
        </Button>,
        <Button
          key="submit"
          variant="ghost"
          size="sm"
          onClick={() => changeStatus(order.id, "pending")}
          title="Enviar para aprovacao"
          className="text-blue-600 hover:bg-blue-50"
        >
          <Send className="h-4 w-4" />
        </Button>,
        <Button
          key="delete"
          variant="ghost"
          size="sm"
          onClick={() => openDeleteConfirm(order)}
          title="Excluir"
          className="text-red-500 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      );
    }

    if (order.status === "pending") {
      buttons.push(
        <Button
          key="approve"
          variant="ghost"
          size="sm"
          onClick={() => changeStatus(order.id, "approved")}
          title="Aprovar"
          className="text-green-600 hover:bg-green-50"
        >
          <CheckCircle className="h-4 w-4" />
        </Button>,
        <Button
          key="cancel"
          variant="ghost"
          size="sm"
          onClick={() => changeStatus(order.id, "cancelled")}
          title="Cancelar"
          className="text-red-500 hover:bg-red-50"
        >
          <XCircle className="h-4 w-4" />
        </Button>
      );
    }

    if (order.status === "approved") {
      buttons.push(
        <Button
          key="order"
          variant="ghost"
          size="sm"
          onClick={() => changeStatus(order.id, "ordered")}
          title="Marcar como pedido enviado"
          className="text-purple-600 hover:bg-purple-50"
        >
          <ShoppingCart className="h-4 w-4" />
        </Button>
      );
    }

    if (order.status === "ordered") {
      buttons.push(
        <Button
          key="receive"
          variant="ghost"
          size="sm"
          onClick={() => changeStatus(order.id, "received")}
          title="Confirmar recebimento"
          className="text-green-600 hover:bg-green-50"
        >
          <PackageCheck className="h-4 w-4" />
        </Button>
      );
    }

    return <div className="flex items-center gap-0.5">{buttons}</div>;
  }

  function renderExpandedRow(order: PurchaseOrder) {
    return (
      <TableRow key={`${order.id}-detail`}>
        <TableCell colSpan={8} className="bg-gray-50/70 p-0">
          <div className="px-6 py-4">
            {/* Items table */}
            <h4 className="mb-2 text-sm font-semibold text-gray-700">
              Itens do Pedido
            </h4>
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      Produto
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      SKU
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">
                      Qtd
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">
                      Preco Unit.
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-gray-100 last:border-0"
                    >
                      <td className="px-4 py-2 font-medium text-gray-900">
                        {item.product.name}
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {item.product.sku}
                      </td>
                      <td className="px-4 py-2 text-right text-gray-700">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-2 text-right text-gray-700">
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-4 py-2 text-right font-medium text-gray-900">
                        {formatCurrency(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 text-sm text-gray-600">
                {order.notes && (
                  <div className="flex items-start gap-2">
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
                    <span>{order.notes}</span>
                  </div>
                )}
                {order.expectedDate && (
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    <span>
                      Previsao de entrega: {formatDate(order.expectedDate)}
                    </span>
                  </div>
                )}
                {order.receivedDate && (
                  <div className="flex items-center gap-2">
                    <PackageCheck className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    <span>
                      Recebido em: {formatDate(order.receivedDate)}
                    </span>
                  </div>
                )}
              </div>
              <div className="text-right text-sm">
                <div className="text-gray-500">
                  Subtotal: {formatCurrency(order.subtotal)}
                </div>
                {order.tax > 0 && (
                  <div className="text-gray-500">
                    Impostos: {formatCurrency(order.tax)}
                  </div>
                )}
                {order.shipping > 0 && (
                  <div className="text-gray-500">
                    Frete: {formatCurrency(order.shipping)}
                  </div>
                )}
                <div className="mt-1 text-base font-semibold text-gray-900">
                  Total: {formatCurrency(order.total)}
                </div>
              </div>
            </div>
          </div>
        </TableCell>
      </TableRow>
    );
  }

  // -------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Pedidos de Compra
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie pedidos de compra junto aos seus fornecedores
          </p>
        </div>
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Novo Pedido
        </Button>
      </div>

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              statusFilter === tab.value
                ? "bg-indigo-600 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16">
          <ShoppingCart className="h-12 w-12 text-gray-300" />
          <p className="mt-4 text-lg font-medium text-gray-500">
            Nenhum pedido encontrado
          </p>
          <p className="mt-1 text-sm text-gray-400">
            {statusFilter
              ? "Nenhum pedido com esse status"
              : "Comece criando seu primeiro pedido de compra"}
          </p>
          {!statusFilter && (
            <Button onClick={openCreateForm} className="mt-4" size="sm">
              <Plus className="h-4 w-4" />
              Criar Pedido
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Numero</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead className="text-center">Itens</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const isExpanded = expandedId === order.id;
                return (
                  <>
                    <TableRow
                      key={order.id}
                      className="cursor-pointer"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : order.id)
                      }
                    >
                      <TableCell>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-gray-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-gray-400" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium text-gray-900">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell>{order.supplier.name}</TableCell>
                      <TableCell className="text-center">
                        {order.items.length}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(order.subtotal)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(order.total)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={order.status}>
                          {statusLabels[order.status] || order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {formatDate(order.createdAt)}
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {renderActions(order)}
                      </TableCell>
                    </TableRow>
                    {isExpanded && renderExpandedRow(order)}
                  </>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / Edit Order Modal */}
      <Modal open={formOpen} onOpenChange={setFormOpen}>
        <ModalContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <ModalHeader>
            <ModalTitle>
              {editingOrder ? "Editar Pedido" : "Novo Pedido de Compra"}
            </ModalTitle>
          </ModalHeader>

          <div className="space-y-5 p-6 pt-4">
            {/* Supplier */}
            <Select
              label="Fornecedor *"
              placeholder="Selecione um fornecedor"
              value={formSupplierId}
              onChange={(e) => setFormSupplierId(e.target.value)}
              options={suppliers.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
            />

            {/* Line items */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  Itens do Pedido *
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addLineItem}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Item
                </Button>
              </div>

              <div className="space-y-3">
                {lineItems.map((li, idx) => {
                  const product = products.find((p) => p.id === li.productId);
                  return (
                    <div
                      key={li.key}
                      className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50/50 p-3 sm:flex-row sm:items-end"
                    >
                      {/* Product select */}
                      <div className="flex-1">
                        <Select
                          label={idx === 0 ? "Produto" : undefined}
                          placeholder="Selecione o produto"
                          value={li.productId}
                          onChange={(e) =>
                            updateLineItem(li.key, "productId", e.target.value)
                          }
                          options={products.map((p) => ({
                            value: p.id,
                            label: `${p.name} (${p.sku})`,
                          }))}
                        />
                      </div>

                      {/* Quantity */}
                      <div className="w-full sm:w-24">
                        <Input
                          label={idx === 0 ? "Qtd" : undefined}
                          type="number"
                          min={1}
                          value={li.quantity}
                          onChange={(e) =>
                            updateLineItem(
                              li.key,
                              "quantity",
                              Math.max(1, parseInt(e.target.value, 10) || 1)
                            )
                          }
                        />
                      </div>

                      {/* Unit Price */}
                      <div className="w-full sm:w-36">
                        <Input
                          label={idx === 0 ? "Preco Unit." : undefined}
                          type="number"
                          min={0}
                          step={0.01}
                          value={li.unitPrice}
                          onChange={(e) =>
                            updateLineItem(
                              li.key,
                              "unitPrice",
                              Math.max(0, parseFloat(e.target.value) || 0)
                            )
                          }
                        />
                      </div>

                      {/* Line total */}
                      <div className="flex items-end gap-2">
                        <div className="w-28 text-right">
                          {idx === 0 && (
                            <span className="mb-1.5 block text-sm font-medium text-gray-700">
                              Total
                            </span>
                          )}
                          <div className="flex h-10 items-center justify-end text-sm font-semibold text-gray-900">
                            {formatCurrency(calcLineTotal(li))}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLineItem(li.key)}
                          disabled={lineItems.length === 1}
                          className="text-red-500 hover:bg-red-50 hover:text-red-600"
                          title="Remover item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Grand total */}
              <div className="mt-3 flex justify-end border-t border-gray-200 pt-3">
                <div className="text-right">
                  <span className="text-sm text-gray-500">Total do Pedido</span>
                  <p className="text-lg font-bold text-gray-900">
                    {formatCurrency(calcGrandTotal(lineItems))}
                  </p>
                </div>
              </div>
            </div>

            {/* Expected date + notes */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Data de Entrega Prevista"
                type="date"
                value={formExpectedDate}
                onChange={(e) => setFormExpectedDate(e.target.value)}
              />
              <div className="w-full">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Observacoes
                </label>
                <textarea
                  className="flex min-h-[80px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="Observacoes sobre o pedido..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingOrder ? "Salvar Alteracoes" : "Criar Pedido"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>Confirmar Exclusao</ModalTitle>
          </ModalHeader>
          <div className="p-6 pt-2">
            <p className="text-sm text-gray-600">
              Tem certeza que deseja excluir o pedido{" "}
              <strong>{deletingOrder?.orderNumber}</strong>? Esta acao nao pode
              ser desfeita.
            </p>
          </div>
          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteModalOpen(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={submitting}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Excluir
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
