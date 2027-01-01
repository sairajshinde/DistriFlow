import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Paperclip,
  Upload,
  Download,
  Package,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiClient, extractErrorMessage } from "../lib/api-client";
import { formatCurrency, formatFileSize, formatDate } from "../lib/format";
import type {
  ApiResponse,
  DocumentRecord,
  InventoryItem,
  PaginatedResult,
} from "../types/api";
import { Modal } from "../components/ui/Modal";
import { TableSkeleton } from "../components/ui/Skeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorBanner } from "../components/ui/ErrorBanner";

const EMPTY_FORM = {
  sku: "",
  productName: "",
  category: "General",
  description: "",
  quantity: "0",
  reorderLevel: "20",
  unitPrice: "",
  unit: "pcs",
};

export function InventoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManage = user?.role === "admin" || user?.role === "distributor";

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [docsProduct, setDocsProduct] = useState<InventoryItem | null>(null);
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, catRes] = await Promise.all([
        apiClient.get<ApiResponse<PaginatedResult<InventoryItem>>>("/inventory", {
          params: {
            limit: 50,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(category ? { category } : {}),
            ...(lowStockOnly ? { lowStock: "true" } : {}),
          },
        }),
        apiClient.get<ApiResponse<string[]>>("/inventory/categories"),
      ]);
      setItems(listRes.data.data.items);
      setCategories(catRes.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load inventory catalog"));
    } finally {
      setLoading(false);
    }
  }, [search, category, lowStockOnly]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadInventory(), 200);
    return () => window.clearTimeout(timer);
  }, [loadInventory]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditing(item);
    setForm({
      sku: item.sku,
      productName: item.productName,
      category: item.category,
      description: item.description || "",
      quantity: String(item.quantity),
      reorderLevel: String(item.reorderLevel),
      unitPrice: String(item.unitPrice),
      unit: item.unit,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        sku: form.sku,
        productName: form.productName,
        category: form.category,
        description: form.description || null,
        quantity: Number(form.quantity),
        reorderLevel: Number(form.reorderLevel),
        unitPrice: Number(form.unitPrice),
        unit: form.unit,
      };
      if (editing) {
        await apiClient.put(`/inventory/${editing.id}`, payload);
        toast.success("SKU updated");
      } else {
        await apiClient.post("/inventory", payload);
        toast.success("SKU added to catalog");
      }
      setFormOpen(false);
      await loadInventory();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save SKU"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: InventoryItem) => {
    if (!window.confirm(`Delete "${item.productName}" (${item.sku})?`)) return;
    try {
      await apiClient.delete(`/inventory/${item.id}`);
      toast.success("SKU deleted");
      await loadInventory();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete SKU"));
    }
  };

  const openDocsModal = async (item: InventoryItem) => {
    setDocsProduct(item);
    setDocsLoading(true);
    try {
      const { data } = await apiClient.get<ApiResponse<DocumentRecord[]>>(
        `/documents/product/${item.id}`
      );
      setDocs(data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load product documents"));
    } finally {
      setDocsLoading(false);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file || !docsProduct) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("productId", String(docsProduct.id));
      await apiClient.post("/documents", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`Uploaded ${file.name}`);
      const { data } = await apiClient.get<ApiResponse<DocumentRecord[]>>(
        `/documents/product/${docsProduct.id}`
      );
      setDocs(data.data);
      await loadInventory();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadDoc = async (doc: DocumentRecord) => {
    try {
      const response = await apiClient.get(`/documents/${doc.id}/download`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(response.data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.originalName;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Download failed"));
    }
  };

  const handleDeleteDoc = async (doc: DocumentRecord) => {
    if (!docsProduct) return;
    try {
      await apiClient.delete(`/documents/${doc.id}`);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      toast.success("Document removed");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to remove document"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Inventory Catalog
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Browse SKUs, monitor reorder thresholds, and manage product spec sheets.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add SKU
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU or product name..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Low stock only
        </label>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadInventory} />}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Package}
              title="No matching SKUs"
              description="Try adjusting your search or filter criteria, or add a new SKU to the catalog."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">SKU / Product</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Stock</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Unit Price</th>
                  <th className="px-5 py-3.5 font-semibold text-center">Docs</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => {
                  const isLow = item.quantity <= item.reorderLevel;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-500">{item.sku}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {item.category}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isLow
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          }`}
                        >
                          {isLow && <AlertTriangle className="h-3 w-3" />}
                          {item.quantity} {item.unit}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => void openDocsModal(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Paperclip className="h-3.5 w-3.5" />
                          {item.documents?.length ?? 0}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {canManage ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60"
                              aria-label="Edit SKU"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(item)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                              aria-label="Delete SKU"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Read-only</span>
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

      {/* Add/Edit SKU Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.sku}` : "Add New Inventory SKU"}
        subtitle="Manage stock thresholds and unit pricing."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                SKU Code
              </label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="DF-NEW-100"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Product Name
            </label>
            <input
              required
              value={form.productName}
              onChange={(e) => setForm({ ...form, productName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Reorder At
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.reorderLevel}
                onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Price (USD)
              </label>
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Unit
              </label>
              <input
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create SKU"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Documents Modal */}
      <Modal
        open={Boolean(docsProduct)}
        onClose={() => setDocsProduct(null)}
        title={`Documents — ${docsProduct?.sku ?? ""}`}
        subtitle={docsProduct?.productName}
      >
        <div className="space-y-4">
          {canManage && (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600 transition-colors">
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Uploading..." : "Upload brochure, spec sheet, or CSV"}</span>
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                onChange={(e) => void handleFileUpload(e.target.files?.[0])}
              />
            </label>
          )}

          {docsLoading ? (
            <TableSkeleton rows={3} cols={2} />
          ) : docs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No documents attached to this SKU yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {docs.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {doc.originalName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatFileSize(doc.fileSize)} • {formatDate(doc.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleDownloadDoc(doc)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50"
                      aria-label="Download"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteDoc(doc)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </div>
  );
}

