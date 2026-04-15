import { cn } from "@/lib/utils";
import { type LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: string;
  change: string;
  changeType: "positive" | "negative";
  icon: LucideIcon;
}

export function KpiCard({ title, value, change, changeType, icon: Icon }: KpiCardProps) {
  const isPositive = changeType === "positive";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full",
            isPositive
              ? "bg-green-100 text-green-600"
              : "bg-red-100 text-red-600"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
      <div className="mt-2 flex items-center gap-1.5">
        {isPositive ? (
          <TrendingUp className="h-4 w-4 text-green-600" />
        ) : (
          <TrendingDown className="h-4 w-4 text-red-600" />
        )}
        <span
          className={cn(
            "text-sm font-medium",
            isPositive ? "text-green-600" : "text-red-600"
          )}
        >
          {change}
        </span>
        <span className="text-sm text-gray-400">vs. anterior</span>
      </div>
    </div>
  );
}
