"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Users,
  X,
  ChevronRight,
} from "lucide-react";
import { useAuth, getRoleHomeRoute } from "@/components/common/AuthProvider";
import { Logo } from "@/components/common/Logo";
import { useToast } from "@/components/common/ToastProvider";
import type { UserRole } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  STUDENT: [
    { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
    { label: "Opportunities", href: "/student/opportunities", icon: Briefcase },
    { label: "Applications", href: "/student/applications", icon: ClipboardList },
  ],
  PLACEMENT_OFFICER: [
    { label: "Dashboard", href: "/officer/dashboard", icon: LayoutDashboard },
    { label: "Opportunities", href: "/officer/opportunities", icon: Briefcase },
    { label: "Applications", href: "/officer/applications", icon: ClipboardList },
    { label: "Partner Companies & Outreach", href: "/officer/outreach", icon: Building2 },
  ],
  ADMIN: [
    { label: "User Management", href: "/admin/users", icon: Users },
    { label: "Opportunities", href: "/officer/opportunities", icon: Briefcase },
    { label: "Applications", href: "/officer/applications", icon: ClipboardList },
    { label: "Partner Companies & Outreach", href: "/officer/outreach", icon: Building2 },
  ],
};

export function PortalShell({
  allowedRoles,
  title,
  subtitle,
  children,
}: {
  allowedRoles: UserRole[];
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace("/login");
      } else if (!allowedRoles.includes(user.role)) {
        showToast("Redirected to your authorized portal.", "info");
        router.replace(getRoleHomeRoute(user.role));
      }
    }
  }, [loading, user, allowedRoles, router, showToast]);

  if (loading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-[#ffffff] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-4 border-[#0a1931]/20 border-t-[#0a1931] animate-spin" />
          <p className="text-sm font-medium text-gray-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const navItems = ROLE_NAV[user.role];

  const handleLogout = async () => {
    await logout();
    showToast("Signed out successfully.", "info");
    router.push("/login");
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-gray-100">
        <Link href="/">
          <Logo size="md" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-gray-500 hover:text-gray-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4">
        <div className="rounded-xl bg-[#ffffff] px-3.5 py-2.5 border border-[#e2e8f0]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0a1931]">
            <Shield className="w-3.5 h-3.5" />
            {user.role.replace("_", " ")}
          </div>
          {user.department && (
            <p className="text-xs text-gray-600 mt-0.5 truncate">{user.department}</p>
          )}
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#0a1931] text-white shadow-xs"
                  : "text-[#163172] hover:bg-[#ffffff] hover:text-[#0a1931]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="h-9 w-9 rounded-full bg-[#eff6ff] text-[#0a1931] font-bold text-xs flex items-center justify-center shrink-0">
            {user.full_name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {user.full_name}
            </p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-dot-grid flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-gray-200/80 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-full bg-white h-full shadow-xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-gray-200/80 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <span>PlacementHub</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-[#0a1931] font-medium truncate">{title}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-[#0a1931] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            {user.role === "STUDENT" && user.cgpa !== null && user.cgpa !== undefined && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-[#ffffff] border border-[#e2e8f0] px-3 py-1 text-xs font-semibold text-[#0a1931]">
                CGPA: {user.cgpa.toFixed(2)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#0a1931]" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-72 rounded-2xl bg-white border border-gray-200 shadow-xl p-4 z-30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Notifications
                  </span>
                  <span className="text-[11px] font-semibold text-[#0a1931]">
                    In-App Feed
                  </span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Placement drive deadlines, status transitions, and interview reminders appear here once connected to live notifications.
                </p>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {subtitle && (
            <p className="text-sm text-[#163172] mb-6">{subtitle}</p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
