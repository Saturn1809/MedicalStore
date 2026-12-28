"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  ApiClientError,
  apiRequest,
  generateIdempotencyKey,
} from "@/lib/api/client";
import { formatShortDate } from "@/lib/format";

interface AdminMedicineRow {
  id: string;
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  packSize: string;
  quantity: number;
}

const PREVIEW_ROWS: AdminMedicineRow[] = [
  {
    id: "m1",
    sku: "DOLO-650",
    brandName: "Dolo 650",
    genericName: "Paracetamol 650mg",
    manufacturer: "Micro Labs Ltd.",
    packSize: "15s",
    quantity: 42,
  },
  {
    id: "m2",
    sku: "PAN-40",
    brandName: "Pantocid 40",
    genericName: "Pantoprazole 40mg",
    manufacturer: "Sun Pharma",
    packSize: "15s",
    quantity: 18,
  },
  {
    id: "m3",
    sku: "AZI-500",
    brandName: "Azithral 500",
    genericName: "Azithromycin 500mg",
    manufacturer: "Alembic",
    packSize: "5s",
    quantity: 0,
  },
  {
    id: "m4",
    sku: "AUG-625",
    brandName: "Augmentin 625 Duo",
    genericName: "Amoxycillin + Clavulanate",
    manufacturer: "GSK",
    packSize: "10s",
    quantity: 11,
  },
];

export default function AdminStockPage() {
  const [rows, setRows] = useState<AdminMedicineRow[]>(PREVIEW_ROWS);
  const [isOfflinePreview, setIsOfflinePreview] = useState(true);
  const [search, setSearch] = useState("");
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(
    "2026-12-22T09:30:00.000Z"
  );
  const [selected, setSelected] = useState<AdminMedicineRow | null>(null);
  const [mode, setMode] = useState<"adjust" | "set">("adjust");
  const [valueInput, setValueInput] = useState("1");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMedicines = useCallback(async () => {
    try {
      const [medRes, storeRes] = await Promise.all([
        apiRequest<{ medicines: AdminMedicineRow[] }>("/medicines?limit=50"),
        apiRequest<{ store: { stockVerifiedAt: string | null } }>("/store"),
      ]);
      setRows(medRes.data.medicines);
      setLastVerifiedAt(storeRes.data.store.stockVerifiedAt);
      setIsOfflinePreview(false);
      setError(null);
    } catch {
      // Backend may not be running locally yet; keep clean preview UI visible
      setIsOfflinePreview(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ medicines: AdminMedicineRow[] }>("/medicines?limit=50"),
      apiRequest<{ store: { stockVerifiedAt: string | null } }>("/store"),
    ])
      .then(([medRes, storeRes]) => {
        if (!active) return;
        setRows(medRes.data.medicines);
        setLastVerifiedAt(storeRes.data.store.stockVerifiedAt);
        setIsOfflinePreview(false);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setIsOfflinePreview(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.brandName.toLowerCase().includes(q) ||
        r.genericName.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const inStockCount = rows.filter((r) => r.quantity > 0).length;
  const outCount = rows.length - inStockCount;

  const handleOpenRow = (row: AdminMedicineRow) => {
    setSelected(row);
    setMode("adjust");
    setValueInput("1");
    setReason("");
    setError(null);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const numeric = Number.parseInt(valueInput, 10);
    if (Number.isNaN(numeric)) {
      setError("Enter a valid whole number.");
      return;
    }

    setSaving(true);
    setError(null);

    if (isOfflinePreview) {
      const nextQty =
        mode === "set"
          ? Math.max(0, numeric)
          : Math.max(0, selected.quantity + numeric);
      setRows((prev) =>
        prev.map((r) => (r.id === selected.id ? { ...r, quantity: nextQty } : r))
      );
      setLastVerifiedAt(new Date().toISOString());
      setSaving(false);
      setSelected(null);
      showToast("Stock saved");
      return;
    }

    try {
      const res = await apiRequest<{ medicine: AdminMedicineRow }>(
        `/medicines/${selected.id}/stock`,
        {
          method: "POST",
          idempotencyKey: generateIdempotencyKey(),
          body: JSON.stringify({
            type: mode,
            value: numeric,
            reason: reason.trim() || undefined,
          }),
        }
      );
      setRows((prev) =>
        prev.map((r) => (r.id === selected.id ? res.data.medicine : r))
      );
      setLastVerifiedAt(new Date().toISOString());
      setSelected(null);
      showToast("Stock saved");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to save stock."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyNoChange = async () => {
    if (isOfflinePreview) {
      setLastVerifiedAt(new Date().toISOString());
      showToast("Stock marked verified");
      return;
    }
    try {
      const res = await apiRequest<{ stockVerifiedAt: string }>(
        "/stock/verify",
        { method: "POST" }
      );
      setLastVerifiedAt(res.data.stockVerifiedAt);
      showToast("Stock marked verified");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Could not verify stock."
      );
    }
  };

  return (
    <AdminShell
      title="Stock Management"
      subtitle={`Last verified ${formatShortDate(lastVerifiedAt)}`}
      role="owner"
    >
      {/* Preview banner when API is disconnected */}
      {isOfflinePreview && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1B3B5C]/20 bg-[#EEF3F7] px-4 py-3 text-[13px] text-[#1B3B5C]">
          <span>
            Showing preview inventory — connect the Render backend and sign in at{" "}
            <a href="/admin/login" className="font-bold underline">
              /admin/login
            </a>{" "}
            for live sync.
          </span>
          <button
            type="button"
            onClick={() => void loadMedicines()}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#1B3B5C]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-[12px] font-medium text-[#5B6472]">Total SKUs</p>
          <p className="tabular mt-1 text-[24px] font-bold text-[#111827]">
            {rows.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-[12px] font-medium text-[#5B6472]">In Stock</p>
          <p className="tabular mt-1 text-[24px] font-bold text-[#1B3B5C]">
            {inStockCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-[12px] font-medium text-[#5B6472]">Out</p>
          <p className="tabular mt-1 text-[24px] font-bold text-[#B42318]">
            {outCount}
          </p>
        </div>
      </div>

      {/* Action & Search Toolbar */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6472]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, generic, or SKU"
            className="h-12 w-full rounded-full border border-[#E5E7EB] bg-white pr-4 pl-10 text-[15px] focus:border-[#1B3B5C] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleVerifyNoChange}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#E8B84B] px-5 text-[14px] font-semibold text-[#111827] transition-colors hover:bg-[#D9A73A]"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Stock checked, no change</span>
        </button>
      </div>

      {/* Tappable Stock List */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Package className="mx-auto h-8 w-8 text-[#5B6472]" />
            <p className="mt-2 text-[15px] font-semibold text-[#111827]">
              No matching medicines
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB]">
            {filtered.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => handleOpenRow(row)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#EEF3F7]/60 active:bg-[#EEF3F7] sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#111827]">
                      {row.brandName}
                    </p>
                    <p className="truncate text-[13px] text-[#5B6472]">
                      {row.genericName} · {row.sku}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <p
                        className={`tabular text-[18px] font-bold leading-none ${
                          row.quantity > 0 ? "text-[#1B3B5C]" : "text-[#B42318]"
                        }`}
                      >
                        {row.quantity}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#5B6472]">
                        {row.quantity > 0 ? "packs" : "out"}
                      </p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F7F8] text-[#1B3B5C]">
                      <Plus className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Confirmation Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed right-4 bottom-24 left-4 z-50 mx-auto flex max-w-xs items-center justify-center gap-2 rounded-full bg-[#1B3B5C] px-5 py-3 text-[14px] font-semibold text-white shadow-lg lg:bottom-8"
          >
            <CheckCircle2 className="h-4 w-4 text-[#E8B84B]" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Sheet (mobile) / Centered Dialog (desktop) */}
      <AnimatePresence>
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Adjust stock for ${selected.brandName}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            />

            <motion.form
              onSubmit={handleSaveStock}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="relative w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl lg:rounded-3xl"
              style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#E5E7EB] lg:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold text-[#111827]">
                    {selected.brandName}
                  </h2>
                  <p className="text-[13px] text-[#5B6472]">
                    Current stock:{" "}
                    <span className="tabular font-semibold text-[#111827]">
                      {selected.quantity} packs
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Mode toggle */}
              <div className="mt-5 grid grid-cols-2 rounded-full bg-[#F6F7F8] p-1">
                <button
                  type="button"
                  onClick={() => setMode("adjust")}
                  className={`h-10 rounded-full text-[13px] font-semibold transition-colors ${
                    mode === "adjust"
                      ? "bg-[#1B3B5C] text-white"
                      : "text-[#5B6472]"
                  }`}
                >
                  Add / Remove
                </button>
                <button
                  type="button"
                  onClick={() => setMode("set")}
                  className={`h-10 rounded-full text-[13px] font-semibold transition-colors ${
                    mode === "set"
                      ? "bg-[#1B3B5C] text-white"
                      : "text-[#5B6472]"
                  }`}
                >
                  Set Exact Qty
                </button>
              </div>

              {/* Quantity stepper */}
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setValueInput((prev) =>
                      String((Number.parseInt(prev, 10) || 0) - 1)
                    )
                  }
                  aria-label="Decrease"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] hover:bg-[#F6F7F8]"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  className="tabular h-12 flex-1 rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] text-center text-[20px] font-bold text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setValueInput((prev) =>
                      String((Number.parseInt(prev, 10) || 0) + 1)
                    )
                  }
                  aria-label="Increase"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] hover:bg-[#F6F7F8]"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="stock-reason"
                  className="block text-[13px] font-medium text-[#111827]"
                >
                  Reason (optional)
                </label>
                <input
                  id="stock-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Weekly shelf count"
                  className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:outline-none"
                />
              </div>

              {error && (
                <p className="mt-3 text-[13px] font-medium text-[#B42318]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="mt-5 h-12 w-full rounded-full bg-[#1B3B5C] text-[15px] font-semibold text-white hover:bg-[#132B43] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save stock"}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
