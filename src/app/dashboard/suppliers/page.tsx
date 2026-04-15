"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Star,
  Pencil,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Building2,
  Package,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalFooter,
} from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn, statusLabels } from "@/lib/utils";

interface Supplier {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  cnpj: string | null;
  rating: number;
  status: string;
  contactPerson: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { products: number };
}

interface SupplierFormData {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  cnpj: string;
  rating: string;
  status: string;
}

const emptyForm: SupplierFormData = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "Brasil",
  cnpj: "",
  rating: "5",
  status: "active",
};

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          )}
          size={size}
        />
      ))}
    </div>
  );
}

export default function SuppliersPage() {
  const { toast } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(
    null
  );
  const [formData, setFormData] = useState<SupplierFormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchSuppliers = useCallback(
    async (searchTerm?: string) => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (searchTerm) params.set("search", searchTerm);
        params.set("limit", "100");

        const res = await fetch(`/api/suppliers?${params.toString()}`);
        if (!res.ok) throw new Error("Falha ao carregar fornecedores");

        const data = await res.json();
        setSuppliers(data.suppliers || []);
      } catch {
        toast("Erro ao carregar fornecedores", "error");
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchSuppliers(search);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, fetchSuppliers]);

  function openCreateModal() {
    setEditingSupplier(null);
    setFormData(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(supplier: Supplier) {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name,
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      city: supplier.city || "",
      state: supplier.state || "",
      country: supplier.country || "Brasil",
      cnpj: supplier.cnpj || "",
      rating: String(supplier.rating),
      status: supplier.status,
    });
    setModalOpen(true);
  }

  function openDeleteModal(supplier: Supplier) {
    setDeletingSupplier(supplier);
    setDeleteModalOpen(true);
  }

  function handleFormChange(
    field: keyof SupplierFormData,
    value: string
  ) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit() {
    if (!formData.name.trim()) {
      toast("O nome do fornecedor e obrigatorio", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        country: formData.country.trim() || null,
        cnpj: formData.cnpj.trim() || null,
        rating: parseInt(formData.rating, 10),
        status: formData.status,
      };

      let res: Response;
      if (editingSupplier) {
        res = await fetch(`/api/suppliers/${editingSupplier.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/suppliers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Erro ao salvar fornecedor");
      }

      toast(
        editingSupplier
          ? "Fornecedor atualizado com sucesso"
          : "Fornecedor criado com sucesso",
        "success"
      );
      setModalOpen(false);
      fetchSuppliers(search);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao salvar fornecedor",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deletingSupplier) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/suppliers/${deletingSupplier.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Erro ao excluir fornecedor");
      }

      toast("Fornecedor excluido com sucesso", "success");
      setDeleteModalOpen(false);
      setDeletingSupplier(null);
      fetchSuppliers(search);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Erro ao excluir fornecedor",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fornecedores</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie seus fornecedores e parceiros comerciais
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Novo Fornecedor
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Buscar por nome, e-mail ou contato..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Supplier Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : suppliers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16">
          <Building2 className="h-12 w-12 text-gray-300" />
          <p className="mt-4 text-lg font-medium text-gray-500">
            Nenhum fornecedor encontrado
          </p>
          <p className="mt-1 text-sm text-gray-400">
            {search
              ? "Tente alterar os termos da busca"
              : "Comece adicionando seu primeiro fornecedor"}
          </p>
          {!search && (
            <Button onClick={openCreateModal} className="mt-4" size="sm">
              <Plus className="h-4 w-4" />
              Adicionar Fornecedor
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {suppliers.map((supplier) => (
            <Card
              key={supplier.id}
              className="group relative transition-shadow hover:shadow-md"
            >
              <CardContent className="p-5">
                {/* Top row: Name + Status */}
                <div className="mb-3 flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold text-gray-900">
                      {supplier.name}
                    </h3>
                    <StarRating rating={supplier.rating} size={14} />
                  </div>
                  <Badge variant={supplier.status} className="ml-2 shrink-0">
                    {statusLabels[supplier.status] || supplier.status}
                  </Badge>
                </div>

                {/* Info rows */}
                <div className="space-y-2 text-sm text-gray-600">
                  {supplier.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span className="truncate">{supplier.email}</span>
                    </div>
                  )}
                  {supplier.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span>{supplier.phone}</span>
                    </div>
                  )}
                  {(supplier.city || supplier.state) && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span>
                        {[supplier.city, supplier.state]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                  )}
                  {supplier.cnpj && (
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span>{supplier.cnpj}</span>
                    </div>
                  )}
                </div>

                {/* Footer: Product count + Actions */}
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Package className="h-3.5 w-3.5" />
                    <span>
                      {supplier._count?.products ?? 0}{" "}
                      {(supplier._count?.products ?? 0) === 1
                        ? "produto"
                        : "produtos"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(supplier)}
                      title="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDeleteModal(supplier)}
                      title="Excluir"
                      className="text-red-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onOpenChange={setModalOpen}>
        <ModalContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <ModalHeader>
            <ModalTitle>
              {editingSupplier ? "Editar Fornecedor" : "Novo Fornecedor"}
            </ModalTitle>
          </ModalHeader>

          <div className="space-y-4 p-6 pt-4">
            <Input
              label="Nome *"
              placeholder="Nome do fornecedor"
              value={formData.name}
              onChange={(e) => handleFormChange("name", e.target.value)}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="E-mail"
                type="email"
                placeholder="email@exemplo.com"
                value={formData.email}
                onChange={(e) => handleFormChange("email", e.target.value)}
              />
              <Input
                label="Telefone"
                placeholder="(11) 99999-9999"
                value={formData.phone}
                onChange={(e) => handleFormChange("phone", e.target.value)}
              />
            </div>

            <Input
              label="Endereco"
              placeholder="Rua, numero, complemento"
              value={formData.address}
              onChange={(e) => handleFormChange("address", e.target.value)}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Cidade"
                placeholder="Sao Paulo"
                value={formData.city}
                onChange={(e) => handleFormChange("city", e.target.value)}
              />
              <Input
                label="Estado"
                placeholder="SP"
                value={formData.state}
                onChange={(e) => handleFormChange("state", e.target.value)}
              />
              <Input
                label="Pais"
                placeholder="Brasil"
                value={formData.country}
                onChange={(e) => handleFormChange("country", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="CNPJ"
                placeholder="00.000.000/0001-00"
                value={formData.cnpj}
                onChange={(e) => handleFormChange("cnpj", e.target.value)}
              />
              <Select
                label="Avaliacao (1-5)"
                value={formData.rating}
                onChange={(e) => handleFormChange("rating", e.target.value)}
                options={[
                  { value: "1", label: "1 estrela" },
                  { value: "2", label: "2 estrelas" },
                  { value: "3", label: "3 estrelas" },
                  { value: "4", label: "4 estrelas" },
                  { value: "5", label: "5 estrelas" },
                ]}
              />
              <Select
                label="Status"
                value={formData.status}
                onChange={(e) => handleFormChange("status", e.target.value)}
                options={[
                  { value: "active", label: "Ativo" },
                  { value: "inactive", label: "Inativo" },
                ]}
              />
            </div>
          </div>

          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingSupplier ? "Salvar Alteracoes" : "Criar Fornecedor"}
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
              Tem certeza que deseja excluir o fornecedor{" "}
              <strong>{deletingSupplier?.name}</strong>? Esta acao nao pode ser
              desfeita.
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
