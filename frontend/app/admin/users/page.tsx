"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  ClipboardList,
  RefreshCw,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { adminService, dashboardService } from "@/services/api";
import type { AdminDashboardStats, User, UserRole } from "@/types";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [uList, sData] = await Promise.all([
        adminService.listUsers(search),
        dashboardService.admin(),
      ]);
      setUsers(uList);
      setStats(sData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let active = true;
    Promise.all([adminService.listUsers(search), dashboardService.admin()])
      .then(([uList, sData]) => {
        if (!active) return;
        setUsers(uList);
        setStats(sData);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load users.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  const handleRoleChange = async (target: User, role: UserRole) => {
    if (target.id === currentUser?.id) {
      showToast("You cannot change your own active admin role.", "error");
      return;
    }
    try {
      await adminService.updateUser(target.id, { role });
      showToast(`Updated ${target.full_name} to ${role}.`, "success");
      await load();
    } catch {
      showToast("Failed to update role.", "error");
    }
  };

  const handleToggleActive = async (target: User) => {
    if (target.id === currentUser?.id) {
      showToast("You cannot deactivate your own account.", "error");
      return;
    }
    try {
      await adminService.updateUser(target.id, { is_active: !target.is_active });
      showToast(
        `${target.full_name} ${target.is_active ? "deactivated" : "activated"}.`,
        "info"
      );
      await load();
    } catch {
      showToast("Failed to update user status.", "error");
    }
  };

  const handleResetDemo = async () => {
    adminService.resetDemo();
    showToast("Demo dataset reset to defaults.", "info");
    await load();
  };

  return (
    <PortalShell
      allowedRoles={["ADMIN"]}
      title="Admin User Management"
      subtitle="Manage platform accounts, assign roles, and monitor campus-wide statistics."
    >
      <div className="space-y-6">
        {/* Platform Stats */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Users", value: stats.total_users, icon: Users },
              { label: "Active Accounts", value: stats.active_users, icon: Shield },
              { label: "Opportunities", value: stats.total_opportunities, icon: Briefcase },
              { label: "Applications", value: stats.total_applications, icon: ClipboardList },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white p-5 border border-gray-200/80 flex items-center gap-4"
                >
                  <div className="h-11 w-11 rounded-full bg-[#ffffff] text-[#0a1931] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-gray-900">
                      {kpi.value}
                    </p>
                    <p className="text-xs font-medium text-gray-500">
                      {kpi.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Search & Reset */}
        <div className="rounded-2xl bg-white p-4 border border-gray-200/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-[#ffffff] border border-gray-200 px-4 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name, email, or department..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : users.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try a different search query."
          />
        ) : (
          <div className="rounded-2xl bg-white border border-gray-200/80 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-[#ffffff] text-xs font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-5">Department</th>
                  <th className="py-3.5 px-5">Role</th>
                  <th className="py-3.5 px-5">Account Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#ffffff]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-gray-900">{u.full_name}</p>
                      <p className="text-xs text-gray-500">{u.email}</p>
                    </td>
                    <td className="py-4 px-5 text-xs text-gray-600">
                      {u.department ?? "—"}
                    </td>
                    <td className="py-4 px-5">
                      <select
                        value={u.role}
                        disabled={u.id === currentUser?.id}
                        onChange={(e) =>
                          handleRoleChange(u, e.target.value as UserRole)
                        }
                        className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-800 disabled:opacity-60"
                        aria-label={`Role for ${u.full_name}`}
                      >
                        <option value="STUDENT">STUDENT</option>
                        <option value="PLACEMENT_OFFICER">
                          PLACEMENT_OFFICER
                        </option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {u.is_active ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        disabled={u.id === currentUser?.id}
                        onClick={() => handleToggleActive(u)}
                        className="rounded-full border border-gray-200 px-3.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                      >
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
