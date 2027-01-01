import { useCallback, useEffect, useState } from "react";
import { Check, X, Trash2, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiClient, extractErrorMessage } from "../lib/api-client";
import { formatDate } from "../lib/format";
import type { ApiResponse, PaginatedResult, User, UserStatus } from "../types/api";
import { RoleBadge, UserStatusBadge } from "../components/ui/StatusBadge";
import { TableSkeleton } from "../components/ui/Skeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorBanner } from "../components/ui/ErrorBanner";

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState<"" | UserStatus>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<ApiResponse<PaginatedResult<User>>>("/users", {
        params: {
          limit: 50,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      });
      setUsers(data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load partners"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const updateStatus = async (target: User, status: UserStatus) => {
    try {
      await apiClient.patch(`/users/${target.id}/status`, { status });
      toast.success(`${target.name} marked as ${status}`);
      await loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update user status"));
    }
  };

  const deleteUser = async (target: User) => {
    if (!window.confirm(`Delete partner account "${target.email}"?`)) return;
    try {
      await apiClient.delete(`/users/${target.id}`);
      toast.success("Partner account deleted");
      await loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete user"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Partner Approvals
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Approve or reject incoming dealer and distributor onboarding requests.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
          {(["", "pending", "approved", "rejected"] as const).map((status) => (
            <button
              key={status || "all"}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {status || "All"}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadUsers} />}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No partner accounts"
              description="No accounts match the selected approval filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Partner</th>
                  <th className="px-5 py-3.5 font-semibold">Company / Region</th>
                  <th className="px-5 py-3.5 font-semibold">Role</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-800 dark:text-slate-200">
                          {u.companyName || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {u.region || "Unassigned"} • Joined {formatDate(u.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-5 py-3.5">
                        <UserStatusBadge status={u.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {isSelf ? (
                          <span className="text-xs text-slate-400">Current session</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {u.status !== "approved" && (
                              <button
                                type="button"
                                onClick={() => void updateStatus(u, "approved")}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                            )}
                            {u.status !== "rejected" && (
                              <button
                                type="button"
                                onClick={() => void updateStatus(u, "rejected")}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950/50"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void deleteUser(u)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                              aria-label="Delete user"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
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
    </div>
  );
}

