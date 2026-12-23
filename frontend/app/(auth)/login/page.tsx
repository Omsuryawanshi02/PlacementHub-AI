"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { loginSchema, type LoginFormValues } from "@/validation/schemas";
import { useAuth, getRoleHomeRoute } from "@/components/common/AuthProvider";
import { Logo } from "@/components/common/Logo";
import { useToast } from "@/components/common/ToastProvider";
import { ApiError } from "@/services/api";

export default function LoginPage() {
  const router = useRouter();
  const { login, switchDemoUser } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values);
      showToast(`Welcome back, ${user.full_name}!`, "success");
      router.push(getRoleHomeRoute(user.role));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Login failed.";
      setServerError(msg);
      showToast(msg, "error");
    }
  };

  const handleQuickDemo = async (userId: string) => {
    setServerError(null);
    try {
      const user = await switchDemoUser(userId);
      showToast(`Signed in as ${user.full_name} (${user.role})`, "success");
      router.push(getRoleHomeRoute(user.role));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Demo login failed.";
      setServerError(msg);
    }
  };

  return (
    <div className="min-h-screen bg-hero-glow flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex">
          <Logo size="lg" />
        </Link>
        <h1 className="mt-5 text-2xl font-bold text-[#0a1931]">
          Sign in to your account
        </h1>
        <p className="mt-1.5 text-sm text-[#163172]">
          Role-aware access for Students, Placement Officers, and Admins
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-lg rounded-2xl border border-[#e2e8f0]">
          {serverError && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-gray-800 mb-1.5"
              >
                College Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="aarav.sharma@placementhub.edu"
                  {...register("email")}
                  className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:border-[#0a1931] focus:ring-2 focus:ring-[#0a1931]/15 focus:outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-gray-800 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register("password")}
                  className="w-full rounded-xl border border-gray-200 pl-10 pr-10 py-2.5 text-sm text-gray-900 focus:border-[#0a1931] focus:ring-2 focus:ring-[#0a1931]/15 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0a1931] px-6 py-3 text-sm font-semibold text-white hover:bg-[#050d1a] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Quick-Login Section */}
          <div className="mt-7 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              <ShieldCheck className="w-4 h-4 text-[#0a1931]" />
              Quick Demo Access
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo("u-student-1")}
                className="rounded-xl border border-[#cbd5e1] bg-[#ffffff] px-3 py-2 text-xs font-semibold text-[#0a1931] hover:bg-[#e2e8f0] transition-colors cursor-pointer"
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo("u-officer-1")}
                className="rounded-xl border border-[#e2e8f0] bg-[#eff6ff] px-3 py-2 text-xs font-semibold text-[#0a1931] hover:bg-[#e2e8f0] transition-colors cursor-pointer"
              >
                Officer
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo("u-admin-1")}
                className="rounded-xl border border-gray-200 bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-[#163172]">
            New student?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#0a1931] hover:underline"
            >
              Create a student account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
