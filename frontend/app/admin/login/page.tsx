"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, Plus, ShieldCheck } from "lucide-react";
import { ApiClientError, apiRequest } from "@/lib/api/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push("/admin");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to sign in right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-[#F6F7F8] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B6472] hover:text-[#1B3B5C]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to storefront
        </Link>

        <div className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm">
          <div className="bg-[#1B3B5C] px-6 py-7 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8B84B] text-[#111827]">
                <Plus className="h-5 w-5" strokeWidth={2.75} />
              </span>
              <div>
                <h1 className="text-[20px] font-bold tracking-[-0.02em]">
                  Kanpur Medical Store
                </h1>
                <p className="text-[12px] text-white/80">
                  Owner &amp; pharmacist stock portal
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="admin-email"
                className="block text-[13px] font-semibold text-[#111827]"
              >
                Email address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@pharmacy.in"
                className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-4 text-[15px] text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[13px] font-semibold text-[#111827]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-4 text-[15px] text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1B3B5C] text-[15px] font-semibold text-white transition-colors hover:bg-[#132B43] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>{loading ? "Signing in..." : "Sign in"}</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 pt-2 text-[12px] text-[#5B6472]">
              <ShieldCheck className="h-4 w-4 text-[#1B3B5C]" />
              <span>Session protected with HTTP-only cookie</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
