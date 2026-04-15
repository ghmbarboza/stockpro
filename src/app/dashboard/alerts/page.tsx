"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUp,
  Bell,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { cn, formatDateTime } from "@/lib/utils";

interface Alert {
  id: string;
  productId: string;
  product: { name: string; sku: string; currentStock: number; minStock: number };
  type: "low_stock" | "out_of_stock" | "overstock";
  message: string;
  isRead: boolean;
  createdAt: string;
}

type FilterTab = "all" | "unread" | "read";

const alertTypeConfig: Record<
  string,
  {
    icon: typeof AlertTriangle;
    iconColor: string;
    bgColor: string;
    borderColor: string;
    label: string;
    variant: string;
  }
> = {
  low_stock: {
    icon: AlertTriangle,
    iconColor: "text-orange-500",
    bgColor: "bg-orange-50",
    borderColor: "border-orange-200",
    label: "Estoque Baixo",
    variant: "low_stock",
  },
  out_of_stock: {
    icon: XCircle,
    iconColor: "text-red-500",
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
    label: "Sem Estoque",
    variant: "out_of_stock",
  },
  overstock: {
    icon: ArrowUp,
    iconColor: "text-blue-500",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    label: "Excesso de Estoque",
    variant: "overstock",
  },
};

export default function AlertsPage() {
  const { toast } = useToast();

  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/alerts");
      if (!res.ok) throw new Error("Falha ao buscar alertas");
      const data = await res.json();
      setAlerts(data.alerts ?? data);
    } catch {
      toast("Erro ao carregar alertas", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  async function handleScanStock() {
    setScanning(true);
    try {
      const res = await fetch("/api/alerts", { method: "POST" });
      if (!res.ok) throw new Error("Falha na verificacao");
      const data = await res.json();
      const count = data.created ?? data.count ?? 0;
      toast(
        count > 0
          ? `${count} novo(s) alerta(s) gerado(s)`
          : "Nenhum novo alerta encontrado",
        count > 0 ? "info" : "success"
      );
      fetchAlerts();
    } catch {
      toast("Erro ao verificar estoque", "error");
    } finally {
      setScanning(false);
    }
  }

  async function handleMarkAsRead(alertId: string) {
    try {
      const res = await fetch(`/api/alerts/${alertId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true }),
      });
      if (!res.ok) throw new Error("Falha ao marcar como lido");

      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a))
      );
      toast("Alerta marcado como lido", "success");
    } catch {
      toast("Erro ao atualizar alerta", "error");
    }
  }

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  const filteredAlerts = alerts.filter((alert) => {
    if (activeTab === "unread") return !alert.isRead;
    if (activeTab === "read") return alert.isRead;
    return true;
  });

  const tabs: { key: FilterTab; label: string }[] = [
    { key: "all", label: "Todos" },
    { key: "unread", label: "Nao Lidos" },
    { key: "read", label: "Lidos" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">
                Alertas de Estoque
              </h1>
              {unreadCount > 0 && (
                <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-full bg-red-500 px-2 text-xs font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Monitore niveis criticos de estoque e tome acao rapidamente.
            </p>
          </div>
        </div>
        <Button onClick={handleScanStock} disabled={scanning}>
          {scanning ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Verificando...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              Verificar Estoque
            </>
          )}
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors",
              activeTab === tab.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            {tab.label}
            {tab.key === "unread" && unreadCount > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-100 px-1.5 text-xs font-semibold text-red-600">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Alert List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-xl border border-gray-200 bg-white p-5"
            >
              <div className="flex items-start gap-4">
                <div className="h-10 w-10 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 rounded bg-gray-200" />
                  <div className="h-3 w-72 rounded bg-gray-200" />
                  <div className="h-3 w-24 rounded bg-gray-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-16">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-8 w-8 text-green-500" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-gray-900">
            {activeTab === "unread"
              ? "Nenhum alerta nao lido"
              : "Nenhum alerta encontrado"}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {activeTab === "unread"
              ? "Todos os alertas foram lidos."
              : "Seu estoque esta em dia!"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const config = alertTypeConfig[alert.type] ?? alertTypeConfig.low_stock;
            const Icon = config.icon;

            return (
              <Card
                key={alert.id}
                className={cn(
                  "cursor-pointer border transition-all hover:shadow-md",
                  alert.isRead
                    ? "border-gray-200 bg-white opacity-75"
                    : cn(config.borderColor, "bg-white ring-1", `ring-${config.borderColor.replace("border-", "")}`)
                )}
                onClick={() => {
                  if (!alert.isRead) handleMarkAsRead(alert.id);
                }}
              >
                <div className="flex items-start gap-4 p-5">
                  {/* Icon */}
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                      config.bgColor
                    )}
                  >
                    <Icon className={cn("h-5 w-5", config.iconColor)} />
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p
                            className={cn(
                              "text-sm",
                              alert.isRead
                                ? "font-medium text-gray-700"
                                : "font-semibold text-gray-900"
                            )}
                          >
                            {alert.product.name}
                          </p>
                          <Badge variant={config.variant}>
                            {config.label}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-gray-600">
                          {alert.message}
                        </p>
                        <div className="mt-2 flex items-center gap-4 text-xs text-gray-400">
                          <span>{formatDateTime(alert.createdAt)}</span>
                          <span>SKU: {alert.product.sku}</span>
                          <span>
                            Estoque: {alert.product.currentStock} /{" "}
                            {alert.product.minStock} min
                          </span>
                        </div>
                      </div>

                      {/* Read indicator */}
                      <div className="shrink-0 pt-1">
                        {!alert.isRead ? (
                          <div className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-gray-300" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Summary footer */}
      {!loading && alerts.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span>Total: {alerts.length} alertas</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              <span>
                {alerts.filter((a) => a.type === "low_stock").length} estoque
                baixo
              </span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              <span>
                {alerts.filter((a) => a.type === "out_of_stock").length} sem
                estoque
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ArrowUp className="h-4 w-4 text-blue-500" />
              <span>
                {alerts.filter((a) => a.type === "overstock").length} excesso
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
