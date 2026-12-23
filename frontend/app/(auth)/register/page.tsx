"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, GraduationCap } from "lucide-react";
import { registerSchema, type RegisterFormValues } from "@/validation/schemas";
import { useAuth } from "@/components/common/AuthProvider";
import { Logo } from "@/components/common/Logo";
import { useToast } from "@/components/common/ToastProvider";
import { ApiError } from "@/services/api";

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerStudent } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema) as never,
    defaultValues: {
      full_name: "",
      email: "",
      department: "Computer Science",
      graduation_year: 2027,
      cgpa: 8.0,
      password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const user = await registerStudent(values);
      showToast(`Welcome to PlacementHub, ${user.full_name}!`, "success");
      router.push("/student/dashboard");
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Registration failed.";
      setServerError(msg);
      showToast(msg, "error");
    }
  };

  return (
    <div className="min-h-screen bg-hero-glow flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link href="/" className="inline-flex">
          <Logo size="lg" />
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-[#0a1931]">
          Student Registration
        </h1>
        <p className="mt-1 text-sm text-[#163172] flex items-center justify-center gap-1.5">
          <GraduationCap className="w-4 h-4 text-[#0a1931]" />
          Public registration creates a Student account only
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-lg rounded-2xl border border-[#e2e8f0]">
          {serverError && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">
                Full Name
              </label>
              <input
                type="text"
                placeholder="e.g. Priya Deshpande"
                {...register("full_name")}
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-[#0a1931] focus:ring-2 focus:ring-[#0a1931]/15 focus:outline-none"
              />
              {errors.full_name && (
                <p className="mt-1 text-xs text-red-600">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">
                College Email
              </label>
              <input
                type="email"
                placeholder="priya.deshpande@placementhub.edu"
                {...register("email")}
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-[#0a1931] focus:ring-2 focus:ring-[#0a1931]/15 focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="block text-sm font-semibold text-gray-800 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  {...register("department")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#0a1931] focus:outline-none"
                />
                {errors.department && (
                  <p className="mt-1 text-xs text-red-600">{errors.department.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1">
                  Grad Year
                </label>
                <input
                  type="number"
                  {...register("graduation_year")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#0a1931] focus:outline-none"
                />
                {errors.graduation_year && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.graduation_year.message}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1">
                  Current CGPA
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...register("cgpa")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#0a1931] focus:outline-none"
                />
                {errors.cgpa && (
                  <p className="mt-1 text-xs text-red-600">{errors.cgpa.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Min 8 characters"
                    {...register("password")}
                    className="w-full rounded-xl border border-gray-200 px-3.5 pr-10 py-2.5 text-sm focus:border-[#0a1931] focus:outline-none"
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

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Repeat password"
                  {...register("confirm_password")}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#0a1931] focus:outline-none"
                />
                {errors.confirm_password && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.confirm_password.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#0a1931] px-6 py-3 text-sm font-semibold text-white hover:bg-[#050d1a] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting ? "Creating Account..." : "Register as Student"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#163172]">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#0a1931] hover:underline"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
