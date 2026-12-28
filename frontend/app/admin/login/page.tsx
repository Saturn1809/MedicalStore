"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Plus, ShieldCheck } from "lucide-react";
import { ApiClientError, apiRequest } from "@/lib/api/client";

interface LoginUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "staff";
  mustChangePassword?: boolean;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [needsPasswordChange, setNeedsPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiRequest<{ user: LoginUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      if (res.data.user.mustChangePassword) {
        setNeedsPasswordChange(true);
        return;
      }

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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 10) {
      setError("New password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: password,
          newPassword,
        }),
      });
      router.push("/admin");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to update password right now. Please try again.");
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
                  {needsPasswordChange
                    ? "Set your permanent admin password"
                    : "Owner & pharmacist stock portal"}
                </p>
              </div>
            </div>
          </div>

          {!needsPasswordChange ? (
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
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] pr-12 pl-4 text-[15px] text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-[#5B6472] hover:text-[#111827]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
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
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4 p-6">
              <p className="rounded-xl bg-[#EEF3F7] px-3.5 py-2.5 text-[13px] text-[#1B3B5C]">
                You signed in with a temporary password. Please create a new
                permanent password (at least 10 characters) to continue.
              </p>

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
                  htmlFor="new-password"
                  className="block text-[13px] font-semibold text-[#111827]"
                >
                  New password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 10 characters"
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] pr-12 pl-4 text-[15px] text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? "Hide new password" : "Show new password"
                    }
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-[#5B6472] hover:text-[#111827]"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-[13px] font-semibold text-[#111827]"
                >
                  Confirm new password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] pr-12 pl-4 text-[15px] text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-[#5B6472] hover:text-[#111827]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1B3B5C] text-[15px] font-semibold text-white transition-colors hover:bg-[#132B43] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{loading ? "Updating..." : "Save new password"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
