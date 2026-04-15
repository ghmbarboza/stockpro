"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  cn,
  formatCurrency,
  statusLabels,
} from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Category {
  id: string;
  name: string;
}

interface Supplier {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  categoryId: string | null;
  supplierId: string | null;
  costPrice: number;
  unitPrice: number;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  location: string | null;
  status: string;
  category: Category | null;
  supplier: Supplier | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ProductFormData {
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  supplierId: string;
  costPrice: string;
  unitPrice: string;
  currentStock: string;
  minStock: string;
  maxStock: string;
  unit: string;
  location: string;
  status: string;
}

const emptyForm: ProductFormData = {
  name: "",
  sku: "",
  description: "",
  categoryId: "",
  supplierId: "",
  costPrice: "",
  unitPrice: "",
  currentStock: "0",
  minStock: "10",
  maxStock: "1000",
  unit: "un",
  location: "",
  status: "active",
};

const unitOptions = [
  { value: "un", label: "Unidade (un)" },
  { value: "kg", label: "Quilograma (kg)" },
  { value: "lt", label: "Litro (lt)" },
  { value: "cx", label: "Caixa (cx)" },
  { value: "pc", label: "Peça (pc)" },
];

const statusOptions = [
  { value: "active", label: "Ativo" },
  { value: "inactive", label: "Inativo" },
  { value: "discontinued", label: "Descontinuado" },
];

const statusFilterOptions = [
  { value: "", label: "Todos os Status" },
  ...statusOptions,
];

// ---------------------------------------------------------------------------
// Skeleton helpers
// ---------------------------------------------------------------------------

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-gray-200 ${className ?? ""}`}
    />
  );
}

function TableRowSkeleton() {
  return (
    <TableRow>
      {Array.from({ length: 8 }).map((_, i) => (
        <TableCell key={i}>
          <SkeletonBlock className="h-5 w-full" />
        </TableCell>
      ))}
    </TableRow>
  );
}

// ---------------------------------------------------------------------------
// Stock indicator
// ---------------------------------------------------------------------------

function StockIndicator({
  current,
  min,
}: {
  current: number;
  min: number;
}) {
  let color = "bg-green-500";
  if (current <= min) {
    color = "bg-red-500";
  } else if (current <= min * 1.5) {
    color = "bg-yellow-500";
  }

  return (
    <div className="flex items-center gap-2">
      <span className={cn("h-2.5 w-2.5 rounded-full", color)} />
      <span className="font-medium">{current}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ProductsPage() {
  const { toast } = useToast();

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(1);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormData>(emptyForm);

  // Delete confirmation
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  // ---------------------------------------------------------------------------
  // Data fetching
  // ---------------------------------------------------------------------------

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (filterCategory) params.set("categoryId", filterCategory);
      if (filterStatus) params.set("status", filterStatus);
      params.set("page", String(page));
      params.set("limit", "20");

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) throw new Error("Falha ao carregar produtos");
      const json = await res.json();
      setProducts(json.products);
      setPagination(json.pagination);
    } catch {
      toast("Erro ao carregar produtos", "error");
    } finally {
      setLoading(false);
    }
  }, [search, filterCategory, filterStatus, page, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Fetch categories and suppliers for dropdowns
  useEffect(() => {
    async function fetchMeta() {
      try {
        const [catRes, supRes] = await Promise.all([
          fetch("/api/categories"),
          fetch("/api/suppliers"),
        ]);
        if (catRes.ok) {
          const cats = await catRes.json();
          setCategories(Array.isArray(cats) ? cats : []);
        }
        if (supRes.ok) {
          const sups = await supRes.json();
          // Suppliers endpoint may return { suppliers: [] } or an array
          setSuppliers(
            Array.isArray(sups) ? sups : Array.isArray(sups.suppliers) ? sups.suppliers : []
          );
        }
      } catch {
        // silently fail – selects will just be empty
      }
    }
    fetchMeta();
  }, []);

  // ---------------------------------------------------------------------------
  // Debounced search
  // ---------------------------------------------------------------------------

  const [searchInput, setSearchInput] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  // ---------------------------------------------------------------------------
  // Form helpers
  // ---------------------------------------------------------------------------

  function openCreateModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      sku: product.sku,
      description: product.description ?? "",
      categoryId: product.categoryId ?? "",
      supplierId: product.supplierId ?? "",
      costPrice: String(product.costPrice),
      unitPrice: String(product.unitPrice),
      currentStock: String(product.currentStock),
      minStock: String(product.minStock),
      maxStock: String(product.maxStock),
      unit: product.unit,
      location: product.location ?? "",
      status: product.status,
    });
    setModalOpen(true);
  }

  function handleFormChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  // ---------------------------------------------------------------------------
  // Save (Create / Update)
  // ---------------------------------------------------------------------------

  async function handleSave() {
    if (!form.name.trim()) {
      toast("O nome do produto é obrigatório", "error");
      return;
    }

    setSaving(true);
    try {
      const body = {
        name: form.name,
        sku: form.sku || undefined,
        description: form.description || undefined,
        categoryId: form.categoryId || undefined,
        supplierId: form.supplierId || undefined,
        costPrice: form.costPrice,
        sellingPrice: form.unitPrice, // API POST uses sellingPrice
        unitPrice: form.unitPrice,
        currentStock: form.currentStock,
        minStock: form.minStock,
        maxStock: form.maxStock,
        unit: form.unit,
        location: form.location || undefined,
        status: form.status,
      };

      const url = editingProduct
        ? `/api/products/${editingProduct.id}`
        : "/api/products";
      const method = editingProduct ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          err.error ?? "Falha ao salvar produto"
        );
      }

      toast(
        editingProduct
          ? "Produto atualizado com sucesso"
          : "Produto criado com sucesso",
        "success"
      );
      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao salvar produto",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Delete
  // ---------------------------------------------------------------------------

  function openDeleteModal(product: Product) {
    setDeletingProduct(product);
    setDeleteModalOpen(true);
  }

  async function handleDelete() {
    if (!deletingProduct) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${deletingProduct.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Falha ao excluir produto");
      toast("Produto excluído com sucesso", "success");
      setDeleteModalOpen(false);
      setDeletingProduct(null);
      fetchProducts();
    } catch {
      toast("Erro ao excluir produto", "error");
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Select options built from fetched data
  // ---------------------------------------------------------------------------

  const categorySelectOptions = [
    { value: "", label: "Todas as Categorias" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const categoryFormOptions = [
    { value: "", label: "Selecione uma categoria" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const supplierFormOptions = [
    { value: "", label: "Selecione um fornecedor" },
    ...suppliers.map((s) => ({ value: s.id, label: s.name })),
  ];

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Header ------------------------------------------------------------- */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Produtos</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie o catálogo de produtos do seu estoque
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Novo Produto
        </Button>
      </div>

      {/* Filters ------------------------------------------------------------ */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por nome, SKU ou descrição..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
            <div className="w-full sm:w-48">
              <Select
                options={categorySelectOptions}
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="w-full sm:w-44">
              <Select
                options={statusFilterOptions}
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products table ----------------------------------------------------- */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Estoque Atual</TableHead>
                <TableHead className="text-right">Preço Custo</TableHead>
                <TableHead className="text-right">Preço Venda</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRowSkeleton key={i} />
                ))
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="flex flex-col items-center justify-center py-12">
                      <Package className="h-12 w-12 text-gray-300" />
                      <p className="mt-3 text-sm font-medium text-gray-500">
                        Nenhum produto encontrado
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Tente ajustar os filtros ou crie um novo produto
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs text-gray-500">
                      {product.sku}
                    </TableCell>
                    <TableCell className="font-medium text-gray-900">
                      {product.name}
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {product.category?.name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <StockIndicator
                        current={product.currentStock}
                        min={product.minStock}
                      />
                    </TableCell>
                    <TableCell className="text-right text-gray-600">
                      {formatCurrency(product.costPrice)}
                    </TableCell>
                    <TableCell className="text-right text-gray-600">
                      {formatCurrency(product.unitPrice)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.status}>
                        {statusLabels[product.status] ?? product.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(product)}
                          title="Editar"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDeleteModal(product)}
                          title="Excluir"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
              <p className="text-sm text-gray-500">
                Mostrando{" "}
                <span className="font-medium">
                  {(pagination.page - 1) * pagination.limit + 1}
                </span>{" "}
                a{" "}
                <span className="font-medium">
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.total
                  )}
                </span>{" "}
                de{" "}
                <span className="font-medium">{pagination.total}</span>{" "}
                produtos
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Próximo
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Modal ------------------------------------------------ */}
      <Modal open={modalOpen} onOpenChange={setModalOpen}>
        <ModalContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <ModalHeader>
            <ModalTitle>
              {editingProduct ? "Editar Produto" : "Novo Produto"}
            </ModalTitle>
            <ModalDescription>
              {editingProduct
                ? "Atualize as informações do produto"
                : "Preencha as informações do novo produto"}
            </ModalDescription>
          </ModalHeader>

          <div className="space-y-4 p-6">
            {/* Row 1: name + sku */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Nome *"
                name="name"
                value={form.name}
                onChange={handleFormChange}
                placeholder="Nome do produto"
              />
              <Input
                label="SKU"
                name="sku"
                value={form.sku}
                onChange={handleFormChange}
                placeholder="Gerado automaticamente"
              />
            </div>

            {/* Description */}
            <div className="w-full">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Descrição
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleFormChange}
                rows={3}
                placeholder="Descrição do produto (opcional)"
                className="flex w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Row 2: category + supplier */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Categoria"
                name="categoryId"
                options={categoryFormOptions}
                value={form.categoryId}
                onChange={handleFormChange}
              />
              <Select
                label="Fornecedor"
                name="supplierId"
                options={supplierFormOptions}
                value={form.supplierId}
                onChange={handleFormChange}
              />
            </div>

            {/* Row 3: prices */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Preço de Custo"
                name="costPrice"
                type="number"
                step="0.01"
                min="0"
                value={form.costPrice}
                onChange={handleFormChange}
                placeholder="0,00"
              />
              <Input
                label="Preço de Venda"
                name="unitPrice"
                type="number"
                step="0.01"
                min="0"
                value={form.unitPrice}
                onChange={handleFormChange}
                placeholder="0,00"
              />
            </div>

            {/* Row 4: stock values */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Estoque Atual"
                name="currentStock"
                type="number"
                min="0"
                value={form.currentStock}
                onChange={handleFormChange}
              />
              <Input
                label="Estoque Mínimo"
                name="minStock"
                type="number"
                min="0"
                value={form.minStock}
                onChange={handleFormChange}
              />
              <Input
                label="Estoque Máximo"
                name="maxStock"
                type="number"
                min="0"
                value={form.maxStock}
                onChange={handleFormChange}
              />
            </div>

            {/* Row 5: unit + location + status */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Unidade"
                name="unit"
                options={unitOptions}
                value={form.unit}
                onChange={handleFormChange}
              />
              <Input
                label="Localização"
                name="location"
                value={form.location}
                onChange={handleFormChange}
                placeholder="Ex: A-01-03"
              />
              <Select
                label="Status"
                name="status"
                options={statusOptions}
                value={form.status}
                onChange={handleFormChange}
              />
            </div>
          </div>

          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingProduct ? "Salvar Alterações" : "Criar Produto"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Modal ----------------------------------------- */}
      <Modal open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>Excluir Produto</ModalTitle>
            <ModalDescription>
              Tem certeza que deseja excluir o produto{" "}
              <span className="font-semibold text-gray-900">
                {deletingProduct?.name}
              </span>
              ? Esta ação não pode ser desfeita.
            </ModalDescription>
          </ModalHeader>
          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteModalOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Excluir
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
