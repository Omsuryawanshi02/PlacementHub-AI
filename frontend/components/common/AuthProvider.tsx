"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authService } from "@/services/api";
import type { User, UserRole } from "@/types";
import type { LoginFormValues, RegisterFormValues } from "@/validation/schemas";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (values: LoginFormValues) => Promise<User>;
  register: (values: RegisterFormValues) => Promise<User>;
  logout: () => Promise<void>;
  switchDemoUser: (userId: string) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getRoleHomeRoute(role: UserRole): string {
  switch (role) {
    case "STUDENT":
      return "/student/dashboard";
    case "PLACEMENT_OFFICER":
      return "/officer/dashboard";
    case "ADMIN":
      return "/admin/users";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService
      .me()
      .then((u) => {
        if (active) setUser(u);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (values: LoginFormValues) => {
    const u = await authService.login(values);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (values: RegisterFormValues) => {
    const u = await authService.register(values);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const switchDemoUser = useCallback(async (userId: string) => {
    const u = await authService.switchDemoUser(userId);
    setUser(u);
    return u;
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, switchDemoUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
