import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  DollarSign,
  Package,
  ShoppingCart,
  AlertTriangle,
  Users,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useAuth } from "../context/AuthContext";
import { apiClient, extractErrorMessage } from "../lib/api-client";
import { formatCurrency, ORDER_STATUS_HEX } from "../lib/format";
import type { ApiResponse, DashboardStats } from "../types/api";
import { Skeleton } from "../components/ui/Skeleton";
import { ErrorBanner } from "../components/ui/ErrorBanner";

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<ApiResponse<DashboardStats>>("/dashboard/stats");
      setStats(data.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load dashboard analytics"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return <ErrorBanner message={error || "No analytics available"} onRetry={loadStats} />;
  }

  const kpiCards = [
    {
      label: user?.role === "dealer" ? "Total Spend" : "Total Revenue",
      value: formatCurrency(stats.kpis.totalRevenue),
      icon: DollarSign,
      tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
    },
    {
      label: "Active Orders",
      value: stats.kpis.totalOrders.toLocaleString(),
      icon: ShoppingCart,
      tone: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400",
    },
    {
      label: "Catalog SKUs",
      value: stats.kpis.totalProducts.toLocaleString(),
      icon: Package,
      tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    },
    {
      label: user?.role === "admin" ? "Pending Approvals" : "Low-Stock SKUs",
      value:
        user?.role === "admin"
          ? stats.kpis.pendingUsersCount.toLocaleString()
          : stats.kpis.lowStockCount.toLocaleString(),
      icon: user?.role === "admin" ? Users : AlertTriangle,
      tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Executive Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live supply chain KPIs, order velocity, and inventory health.
          </p>
        </div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          Manage Orders
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                6-Month Revenue Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Excludes cancelled orders
              </p>
            </div>
            <TrendingUp className="h-4.5 w-4.5 text-indigo-500" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthlySales}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #334155",
                    backgroundColor: "#0f172a",
                    color: "#f8fafc",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#revGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Order Status Mix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Current distribution across workflow stages
          </p>
          {stats.orderStatusBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">No orders yet</p>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.orderStatusBreakdown}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {stats.orderStatusBreakdown.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={ORDER_STATUS_HEX[entry.status] || "#64748b"}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {stats.orderStatusBreakdown.map((entry) => (
                  <div key={entry.status} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 capitalize text-slate-600 dark:text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: ORDER_STATUS_HEX[entry.status] }}
                      />
                      {entry.status}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {entry.count}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top selling products */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Top Selling SKUs
            </h2>
            <Link
              to="/inventory"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View catalog
            </Link>
          </div>
          {stats.topSellingProducts.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No sales data yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase text-slate-500">
                    <th className="pb-2.5 font-medium">Product</th>
                    <th className="pb-2.5 font-medium text-right">Qty Sold</th>
                    <th className="pb-2.5 font-medium text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.topSellingProducts.map((item) => (
                    <tr key={item.inventoryId}>
                      <td className="py-3">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-500">{item.sku}</p>
                      </td>
                      <td className="py-3 text-right font-medium text-slate-700 dark:text-slate-300">
                        {item.quantitySold}
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low stock alerts */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Low-Stock Alerts
            </h2>
            <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              {stats.kpis.lowStockCount} below reorder
            </span>
          </div>
          {stats.lowStockProducts.length === 0 ? (
            <p className="text-sm text-emerald-600 dark:text-emerald-400 py-8 text-center">
              All active SKUs are healthy and above reorder thresholds.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.lowStockProducts.map((item) => {
                const ratio = Math.min(
                  100,
                  item.reorderLevel > 0 ? Math.round((item.quantity / item.reorderLevel) * 100) : 100
                );
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-500">{item.sku}</p>
                      </div>
                      <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {item.quantity} / {item.reorderLevel} {item.unit}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

