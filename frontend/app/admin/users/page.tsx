"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  KeyRound,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AdminShell, type AdminAuthUser } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/lib/api/client";

interface StoreUserRow {
  id: string;
  name: string;
  email: string;
  role: "owner" | "staff";
  active: boolean;
  mustChangePassword?: boolean;
  createdAt?: string;
}

interface TempPasswordNotice {
  email: string;
  temporaryPassword: string;
}

function AdminUsersContent({ currentUser }: { currentUser: AdminAuthUser }) {
  const [users, setUsers] = useState<StoreUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [tempNotice, setTempNotice] = useState<TempPasswordNotice | null>(null);
  const [copied, setCopied] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let active = true;
    apiRequest<{ users: StoreUserRow[] }>("/users")
      .then((res) => {
        if (!active) return;
        setUsers(res.data.users);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError ? err.message : "Failed to load users."
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await apiRequest<{
        user: StoreUserRow;
        temporaryPassword?: string;
      }>("/users", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      setUsers((prev) => [res.data.user, ...prev]);
      setShowAdd(false);
      setName("");
      setEmail("");
      if (res.data.temporaryPassword) {
        setTempNotice({
          email: res.data.user.email,
          temporaryPassword: res.data.temporaryPassword,
        });
      }
      showToast("Staff account created");
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : "Could not create staff account."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (target: StoreUserRow) => {
    try {
      const res = await apiRequest<{ user: StoreUserRow }>(
        `/users/${target.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ active: !target.active }),
        }
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? res.data.user : u))
      );
      showToast(
        res.data.user.active ? "Account activated" : "Account deactivated"
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Could not update user."
      );
    }
  };

  const handleResetPassword = async (target: StoreUserRow) => {
    try {
      const res = await apiRequest<{ temporaryPassword?: string }>(
        `/users/${target.id}/reset-password`,
        { method: "POST" }
      );
      if (res.data.temporaryPassword) {
        setTempNotice({
          email: target.email,
          temporaryPassword: res.data.temporaryPassword,
        });
      }
      showToast("Temporary password issued");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not reset password."
      );
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-[#5B6472]">
          Role-gated staff accounts for{" "}
          <strong className="text-[#111827]">Kanpur Medical Store</strong>
        </p>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowAdd(true);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B3B5C] px-4 text-[13px] font-semibold text-white hover:bg-[#132B43]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add Staff</span>
        </button>
      </div>

      {/* One-time temporary password banner */}
      {tempNotice && (
        <div className="rounded-2xl border border-[#E8B84B] bg-[#FFFBEB] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[13px] font-bold text-[#92400E]">
                One-time temporary password (shown once)
              </p>
              <p className="text-[12px] text-[#78350F]">
                Share this securely with <strong>{tempNotice.email}</strong>.
                They will be forced to change it on first login.
              </p>
              <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 font-mono text-[14px] font-bold text-[#111827] ring-1 ring-[#FDE68A]">
                <span>{tempNotice.temporaryPassword}</span>
                <button
                  type="button"
                  onClick={() => void handleCopy(tempNotice.temporaryPassword)}
                  aria-label="Copy temporary password"
                  className="text-[#1B3B5C] hover:opacity-80"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTempNotice(null)}
              aria-label="Dismiss password notice"
              className="rounded-full p-1 text-[#92400E] hover:bg-[#FEF3C7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-[#B42318]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white"
            />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white px-6 py-12 text-center">
          <Users className="mx-auto h-10 w-10 text-[#9CA3AF]" />
          <p className="mt-3 text-[15px] font-semibold text-[#111827]">
            No users found
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white">
          {users.map((u) => {
            const isSelf = u.id === currentUser.id;
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[15px] font-semibold text-[#111827]">
                      {u.name}
                    </p>
                    <span className="rounded-full bg-[#EEF3F7] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1B3B5C]">
                      {u.role}
                    </span>
                    {!u.active && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#B42318]">
                        Inactive
                      </span>
                    )}
                    {isSelf && (
                      <span className="text-[11px] font-medium text-[#5B6472]">
                        (You)
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[13px] text-[#5B6472]">
                    {u.email}
                  </p>
                </div>

                {!isSelf && u.role !== "owner" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleResetPassword(u)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-[12px] font-semibold text-[#111827] hover:border-[#1B3B5C] hover:text-[#1B3B5C]"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Reset Password</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(u)}
                      className={`inline-flex h-9 items-center rounded-full px-3.5 text-[12px] font-semibold ${
                        u.active
                          ? "bg-red-50 text-[#B42318] hover:bg-red-100"
                          : "bg-[#EEF3F7] text-[#1B3B5C] hover:bg-[#DDE8F1]"
                      }`}
                    >
                      {u.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Staff Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAdd(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-bold text-[#111827]">
                  Add Staff Member
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  aria-label="Close modal"
                  className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F6F7F8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-1 text-[13px] text-[#5B6472]">
                Staff accounts can view inventory and update stock counts. A
                temporary password will be generated automatically.
              </p>

              <form onSubmit={handleAddStaff} className="mt-4 space-y-3.5">
                {formError && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                    {formError}
                  </p>
                )}

                <div>
                  <label className="text-[12px] font-semibold text-[#111827]">
                    Full Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Amit Verma"
                    className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#111827]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="amit@kanpurmedical.in"
                    className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-2 h-12 w-full rounded-full bg-[#1B3B5C] text-[14px] font-semibold text-white hover:bg-[#132B43] disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Staff Account"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111827] px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg lg:bottom-8"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <AdminShell
      title="Users & Staff"
      subtitle="Create staff accounts, reset passwords & manage access"
      requireOwner
    >
      {(user) => <AdminUsersContent currentUser={user} />}
    </AdminShell>
  );
}
