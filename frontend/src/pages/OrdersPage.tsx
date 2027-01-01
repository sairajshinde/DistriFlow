import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2, ShoppingCart, Search } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiClient, extractErrorMessage } from "../lib/api-client";
import { formatCurrency, formatDate } from "../lib/format";
import type {
  ApiResponse,
  InventoryItem,
  Order,
  OrderStatus,
  PaginatedResult,
} from "../types/api";
import { OrderStatusBadge } from "../components/ui/StatusBadge";
import { Modal } from "../components/ui/Modal";
import { TableSkeleton } from "../components/ui/Skeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorBanner } from "../components/ui/ErrorBanner";

const NEXT_STATUS_BY_CURRENT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["approved", "cancelled"],
  approved: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function OrdersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManageStatus = user?.role === "admin" || user?.role === "distributor";

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Array<{ inventoryId: string; quantity: string }>>([
    { inventoryId: "", quantity: "1" },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ordRes, invRes] = await Promise.all([
        apiClient.get<ApiResponse<PaginatedResult<Order>>>("/orders", {
          params: {
            limit: 50,
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        apiClient.get<ApiResponse<PaginatedResult<InventoryItem>>>("/inventory", {
          params: { limit: 100 },
        }),
      ]);
      setOrders(ordRes.data.data.items);
      setProducts(invRes.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load orders"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadOrders(), 200);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const productById = new Map(products.map((p) => [String(p.id), p]));

  const estimatedTotal = lines.reduce((sum, line) => {
    const product = productById.get(line.inventoryId);
    const qty = Number(line.quantity) || 0;
    return sum + (product ? product.unitPrice * qty : 0);
  }, 0);

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    const payloadItems = lines
      .filter((l) => l.inventoryId && Number(l.quantity) > 0)
      .map((l) => ({ inventoryId: Number(l.inventoryId), quantity: Number(l.quantity) }));

    if (payloadItems.length === 0) {
      toast.error("Add at least one SKU line item");
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post("/orders", {
        items: payloadItems,
        notes: notes.trim() || null,
      });
      toast.success("Order placed successfully — stock reserved");
      setCreateOpen(false);
      setNotes("");
      setLines([{ inventoryId: "", quantity: "1" }]);
      await loadOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to place order"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    try {
      await apiClient.patch(`/orders/${orderId}/status`, { status });
      toast.success(`Order updated to ${status}`);
      await loadOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update order status"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Purchase Orders
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user?.role === "dealer"
              ? "Place new orders and track fulfillment status."
              : "Review incoming dealer orders, approve dispatches, and manage stock."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Order
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number or notes..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | OrderStatus)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-900 dark:text-white"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadOrders} />}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : orders.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ShoppingCart}
              title="No orders found"
              description="Place a new purchase order to reserve inventory and start fulfillment."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Order #</th>
                  <th className="px-5 py-3.5 font-semibold">Partner</th>
                  <th className="px-5 py-3.5 font-semibold">Items</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Total</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((order) => {
                  const nextStatuses = canManageStatus
                    ? NEXT_STATUS_BY_CURRENT[order.status]
                    : order.status === "pending"
                      ? (["cancelled"] as OrderStatus[])
                      : [];

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {order.customer?.companyName || order.customer?.name || "—"}
                        </p>
                        <p className="text-xs text-slate-500">{order.customer?.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        <div className="space-y-0.5">
                          {order.items.slice(0, 2).map((line) => (
                            <p key={line.id} className="text-xs">
                              {line.quantity}× {line.productName}
                            </p>
                          ))}
                          {order.items.length > 2 && (
                            <p className="text-xs text-slate-400">
                              +{order.items.length - 2} more
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {nextStatuses.length > 0 ? (
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {nextStatuses.map((next) => (
                              <button
                                key={next}
                                type="button"
                                onClick={() => void handleStatusChange(order.id, next)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                                  next === "cancelled"
                                    ? "border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/50"
                                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                                }`}
                              >
                                {next === "cancelled" ? "Cancel" : `Mark ${next}`}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Completed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Purchase Order"
        subtitle="Totals are verified server-side and inventory stock is locked transactionally."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="space-y-3">
            {lines.map((line, idx) => {
              const selectedProduct = productById.get(line.inventoryId);
              return (
                <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                  <select
                    required
                    value={line.inventoryId}
                    onChange={(e) => {
                      const next = [...lines];
                      next[idx] = { ...next[idx], inventoryId: e.target.value };
                      setLines(next);
                    }}
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Select SKU...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.quantity === 0}>
                        {p.sku} — {p.productName} ({p.quantity} in stock, {formatCurrency(p.unitPrice)})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={selectedProduct?.quantity ?? 9999}
                    required
                    value={line.quantity}
                    onChange={(e) => {
                      const next = [...lines];
                      next[idx] = { ...next[idx], quantity: e.target.value };
                      setLines(next);
                    }}
                    className="w-24 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove line"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => setLines([...lines, { inventoryId: "", quantity: "1" }])}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Add another SKU line
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Delivery / Dispatch Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Warehouse bay, courier instructions, PO reference..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Estimated Order Total
            </span>
            <span className="text-lg font-bold text-slate-900 dark:text-white">
              {formatCurrency(estimatedTotal)}
            </span>
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? "Placing Order..." : "Place Order"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

