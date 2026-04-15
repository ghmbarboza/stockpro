"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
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
  ModalDescription,
  ModalFooter,
} from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDateTime, statusLabels } from "@/lib/utils";

interface Product {
  id: string;
  name: string;
  sku: string;
}

interface Movement {
  id: string;
  productId: string;
  product: Product;
  userId: string | null;
  user: { name: string } | null;
  type: "in" | "out" | "adjustment";
  quantity: number;
  reason: string;
  reference: string | null;
  notes: string | null;
  createdAt: string;
}

const typeOptions = [
  { value: "", label: "Todos os tipos" },
  { value: "in", label: "Entrada" },
  { value: "out", label: "Saida" },
  { value: "adjustment", label: "Ajuste" },
];

const reasonOptions = [
  { value: "purchase", label: "Compra" },
  { value: "sale", label: "Venda" },
  { value: "adjustment", label: "Ajuste" },
  { value: "return", label: "Devolucao" },
  { value: "damage", label: "Avaria" },
  { value: "transfer", label: "Transferencia" },
];

const movementTypeConfig: Record<
  string,
  { variant: string; prefix: string; label: string }
> = {
  in: { variant: "received", prefix: "+", label: "Entrada" },
  out: { variant: "cancelled", prefix: "-", label: "Saida" },
  adjustment: { variant: "pending", prefix: "", label: "Ajuste" },
};

export default function MovementsPage() {
  const { toast } = useToast();

  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState("");
  const [filterSearch, setFilterSearch] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  // New movement form
  const [formProductId, setFormProductId] = useState("");
  const [formType, setFormType] = useState("in");
  const [formQuantity, setFormQuantity] = useState("");
  const [formReason, setFormReason] = useState("purchase");
  const [formReference, setFormReference] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType) params.set("type", filterType);
      if (filterSearch) params.set("search", filterSearch);
      if (filterDateFrom) params.set("dateFrom", filterDateFrom);
      if (filterDateTo) params.set("dateTo", filterDateTo);

      const res = await fetch(`/api/movements?${params.toString()}`);
      if (!res.ok) throw new Error("Falha ao buscar movimentacoes");
      const data = await res.json();
      setMovements(data.movements ?? data);
    } catch {
      toast("Erro ao carregar movimentacoes", "error");
    } finally {
      setLoading(false);
    }
  }, [filterType, filterSearch, filterDateFrom, filterDateTo, toast]);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products?limit=500");
      if (!res.ok) return;
      const data = await res.json();
      setProducts(data.products ?? data);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function resetForm() {
    setFormProductId("");
    setFormType("in");
    setFormQuantity("");
    setFormReason("purchase");
    setFormReference("");
    setFormNotes("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formProductId) {
      toast("Selecione um produto", "error");
      return;
    }

    const qty = parseInt(formQuantity, 10);
    if (!qty || qty <= 0) {
      toast("Informe uma quantidade valida", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: formProductId,
          type: formType,
          quantity: qty,
          reason: formReason,
          reference: formReference || undefined,
          notes: formNotes || undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Falha ao registrar movimentacao");
      }

      toast("Movimentacao registrada com sucesso!", "success");
      setModalOpen(false);
      resetForm();
      fetchMovements();
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao registrar movimentacao",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  const productSelectOptions = products.map((p) => ({
    value: p.id,
    label: `${p.name} (${p.sku})`,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Movimentacoes de Estoque
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Registre e acompanhe todas as entradas, saidas e ajustes do seu
            estoque.
          </p>
        </div>
        <Modal open={modalOpen} onOpenChange={setModalOpen}>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Nova Movimentacao
          </Button>

          <ModalContent className="max-w-xl">
            <form onSubmit={handleSubmit}>
              <ModalHeader>
                <ModalTitle>Nova Movimentacao</ModalTitle>
                <ModalDescription>
                  Registre uma nova movimentacao de estoque.
                </ModalDescription>
              </ModalHeader>

              <div className="space-y-4 p-6">
                <Select
                  label="Produto"
                  placeholder="Selecione o produto"
                  options={productSelectOptions}
                  value={formProductId}
                  onChange={(e) => setFormProductId(e.target.value)}
                  required
                />

                <div className="grid grid-cols-2 gap-4">
                  <Select
                    label="Tipo"
                    options={[
                      { value: "in", label: "Entrada" },
                      { value: "out", label: "Saida" },
                      { value: "adjustment", label: "Ajuste" },
                    ]}
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                  />
                  <Input
                    label="Quantidade"
                    type="number"
                    min={1}
                    placeholder="0"
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(e.target.value)}
                    required
                  />
                </div>

                <Select
                  label="Motivo"
                  options={reasonOptions}
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                />

                <Input
                  label="Referencia"
                  placeholder="Ex: PO-202604-0001"
                  value={formReference}
                  onChange={(e) => setFormReference(e.target.value)}
                />

                <div className="w-full">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Observacoes
                  </label>
                  <textarea
                    className="flex min-h-[80px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Observacoes adicionais..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                  />
                </div>
              </div>

              <ModalFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setModalOpen(false);
                    resetForm();
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    "Registrar Movimentacao"
                  )}
                </Button>
              </ModalFooter>
            </form>
          </ModalContent>
        </Modal>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
          <SlidersHorizontal className="h-4 w-4" />
          Filtros
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            options={typeOptions}
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            placeholder="Tipo de movimentacao"
          />
          <div className="relative">
            <Input
              placeholder="Buscar produto..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              className="pl-9"
            />
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          </div>
          <Input
            type="date"
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
            placeholder="Data inicial"
          />
          <Input
            type="date"
            value={filterDateTo}
            onChange={(e) => setFilterDateTo(e.target.value)}
            placeholder="Data final"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8">
            <div className="space-y-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="h-5 w-32 animate-pulse rounded bg-gray-200" />
                  <div className="h-5 w-40 animate-pulse rounded bg-gray-200" />
                  <div className="h-5 w-20 animate-pulse rounded bg-gray-200" />
                  <div className="h-5 w-16 animate-pulse rounded bg-gray-200" />
                  <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
                  <div className="h-5 w-28 animate-pulse rounded bg-gray-200" />
                  <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
                </div>
              ))}
            </div>
          </div>
        ) : movements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <ArrowDownCircle className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-gray-900">
              Nenhuma movimentacao encontrada
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Registre a primeira movimentacao de estoque.
            </p>
            <Button className="mt-4" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Nova Movimentacao
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Quantidade</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Referencia</TableHead>
                <TableHead>Usuario</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((mov) => {
                const config = movementTypeConfig[mov.type] ?? {
                  variant: "pending",
                  prefix: "",
                  label: mov.type,
                };

                return (
                  <TableRow key={mov.id}>
                    <TableCell className="whitespace-nowrap text-sm text-gray-500">
                      {formatDateTime(mov.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900">
                          {mov.product.name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {mov.product.sku}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={config.variant}>
                        {mov.type === "in" && (
                          <ArrowDownCircle className="mr-1 h-3 w-3" />
                        )}
                        {mov.type === "out" && (
                          <ArrowUpCircle className="mr-1 h-3 w-3" />
                        )}
                        {config.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      <span
                        className={
                          mov.type === "in"
                            ? "text-green-600"
                            : mov.type === "out"
                              ? "text-red-600"
                              : "text-amber-600"
                        }
                      >
                        {config.prefix}
                        {mov.quantity}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-600">
                        {statusLabels[mov.reason] ?? mov.reason}
                      </span>
                    </TableCell>
                    <TableCell>
                      {mov.reference ? (
                        <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {mov.reference}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-300">&mdash;</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {mov.user?.name ?? "Sistema"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
