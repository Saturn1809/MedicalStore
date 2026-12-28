"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  History,
  Minus,
  Package,
  Plus,
  Search,
  X,
} from "lucide-react";
import { AdminShell, type AdminAuthUser } from "@/components/admin/AdminShell";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import {
  DOSAGE_FORM_PRESETS,
  getDosageFormPreset,
} from "@/data/dosageForms";
import {
  ApiClientError,
  apiRequest,
  generateIdempotencyKey,
} from "@/lib/api/client";
import { formatPaiseToRupees, formatShortDate } from "@/lib/format";

interface AdminMedicineRow {
  id: string;
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength?: string;
  form?: string;
  packSize: string;
  quantity: number;
  ptrPaise?: number | null;
  ptcPaise?: number | null;
  active?: boolean;
}

interface StockMovementRow {
  id: string;
  type: "adjust" | "set" | "import";
  delta: number;
  beforeQty: number;
  afterQty: number;
  reason?: string;
  createdAt: string;
}

interface MedicineFormState {
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  packSize: string;
  ptrRupees: string;
  ptcRupees: string;
  active: boolean;
}

const EMPTY_FORM: MedicineFormState = {
  sku: "",
  brandName: "",
  genericName: "",
  manufacturer: "",
  strength: "",
  form: "Tablet",
  packSize: "",
  ptrRupees: "",
  ptcRupees: "",
  active: true,
};

function parseRupeesToPaise(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const parsed = Number.parseFloat(trimmed);
  if (Number.isNaN(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

function AdminStockContent({ user }: { user: AdminAuthUser }) {
  const isOwner = user.role === "owner";

  const [rows, setRows] = useState<AdminMedicineRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([]);
  const [currentCursor, setCurrentCursor] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  // Stock Drawer state
  const [selected, setSelected] = useState<AdminMedicineRow | null>(null);
  const [drawerTab, setDrawerTab] = useState<"stock" | "history">("stock");
  const [mode, setMode] = useState<"adjust" | "set">("adjust");
  const [valueInput, setValueInput] = useState("1");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  // Movement history state
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);

  // Add / Edit Medicine modal state
  const [editingMed, setEditingMed] = useState<AdminMedicineRow | null>(null);
  const [showMedModal, setShowMedModal] = useState(false);
  const [medForm, setMedForm] = useState<MedicineFormState>(EMPTY_FORM);
  const [medSaving, setMedSaving] = useState(false);
  const [medError, setMedError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  // Debounce search input
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query) return;
    const timer = setTimeout(() => {
      setQuery(trimmed);
      setCursorStack([]);
      setCurrentCursor(null);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, query]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    const params = new URLSearchParams({ limit: "20" });
    if (query) params.set("q", query);
    if (currentCursor) params.set("cursor", currentCursor);

    try {
      const [medRes, storeRes] = await Promise.all([
        apiRequest<{ medicines: AdminMedicineRow[] }>(
          `/medicines?${params.toString()}`
        ),
        apiRequest<{ store: { stockVerifiedAt: string | null } }>("/store"),
      ]);
      setRows(medRes.data.medicines);
      setNextCursor(
        typeof medRes.meta?.nextCursor === "string"
          ? medRes.meta.nextCursor
          : null
      );
      setLastVerifiedAt(storeRes.data.store.stockVerifiedAt);
    } catch (err) {
      setPageError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load inventory from server."
      );
    } finally {
      setLoading(false);
    }
  }, [query, currentCursor]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ limit: "20" });
    if (query) params.set("q", query);
    if (currentCursor) params.set("cursor", currentCursor);

    Promise.all([
      apiRequest<{ medicines: AdminMedicineRow[] }>(
        `/medicines?${params.toString()}`
      ),
      apiRequest<{ store: { stockVerifiedAt: string | null } }>("/store"),
    ])
      .then(([medRes, storeRes]) => {
        if (!active) return;
        setRows(medRes.data.medicines);
        setNextCursor(
          typeof medRes.meta?.nextCursor === "string"
            ? medRes.meta.nextCursor
            : null
        );
        setLastVerifiedAt(storeRes.data.store.stockVerifiedAt);
        setPageError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load inventory from server."
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, currentCursor]);

  const loadMovements = async (medicineId: string) => {
    setLoadingMovements(true);
    try {
      const res = await apiRequest<{ movements: StockMovementRow[] }>(
        `/medicines/${medicineId}/movements?limit=20`
      );
      setMovements(res.data.movements);
    } catch {
      setMovements([]);
    } finally {
      setLoadingMovements(false);
    }
  };

  const openStockDrawer = (row: AdminMedicineRow) => {
    setSelected(row);
    setDrawerTab("stock");
    setMode("adjust");
    setValueInput("1");
    setReason("");
    setDrawerError(null);
    setMovements([]);
  };

  const openAddMedicine = () => {
    setEditingMed(null);
    setMedForm(EMPTY_FORM);
    setMedError(null);
    setShowMedModal(true);
  };

  const openEditMedicine = (row: AdminMedicineRow) => {
    setEditingMed(row);
    setMedForm({
      sku: row.sku,
      brandName: row.brandName,
      genericName: row.genericName,
      manufacturer: row.manufacturer,
      strength: row.strength ?? "",
      form: row.form ?? "",
      packSize: row.packSize ?? "",
      ptrRupees:
        typeof row.ptrPaise === "number" ? (row.ptrPaise / 100).toFixed(2) : "",
      ptcRupees:
        typeof row.ptcPaise === "number" ? (row.ptcPaise / 100).toFixed(2) : "",
      active: row.active ?? true,
    });
    setMedError(null);
    setShowMedModal(true);
  };

  const handleSaveMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    setMedSaving(true);
    setMedError(null);

    const payload = {
      sku: medForm.sku.trim() || undefined,
      brandName: medForm.brandName.trim(),
      genericName: medForm.genericName.trim(),
      manufacturer: medForm.manufacturer.trim(),
      strength: medForm.strength.trim(),
      form: medForm.form.trim(),
      packSize: medForm.packSize.trim(),
      ptrPaise: parseRupeesToPaise(medForm.ptrRupees),
      ptcPaise: parseRupeesToPaise(medForm.ptcRupees),
      active: medForm.active,
    };

    try {
      if (editingMed) {
        const res = await apiRequest<{ medicine: AdminMedicineRow }>(
          `/medicines/${editingMed.id}`,
          { method: "PATCH", body: JSON.stringify(payload) }
        );
        setRows((prev) =>
          prev.map((r) => (r.id === editingMed.id ? res.data.medicine : r))
        );
        showToast("Medicine updated");
      } else {
        await apiRequest<{ medicine: AdminMedicineRow }>("/medicines", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast("Medicine added");
        await loadData();
      }
      setShowMedModal(false);
    } catch (err) {
      setMedError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to save medicine details."
      );
    } finally {
      setMedSaving(false);
    }
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const numeric = Number.parseInt(valueInput, 10);
    if (Number.isNaN(numeric)) {
      setDrawerError("Enter a valid whole number.");
      return;
    }

    setSaving(true);
    setDrawerError(null);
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
      setDrawerError(
        err instanceof ApiClientError ? err.message : "Failed to save stock."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyNoChange = async () => {
    try {
      const res = await apiRequest<{ stockVerifiedAt: string }>(
        "/stock/verify",
        { method: "POST" }
      );
      setLastVerifiedAt(res.data.stockVerifiedAt);
      showToast("Stock marked verified");
    } catch (err) {
      setPageError(
        err instanceof ApiClientError ? err.message : "Could not verify stock."
      );
    }
  };

  const inStockCount = rows.filter((r) => r.quantity > 0).length;
  const outCount = rows.length - inStockCount;

  const activePreset = getDosageFormPreset(medForm.form);

  return (
    <div className="space-y-5">
      {/* Header status strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-[#5B6472]">
          Last verified:{" "}
          <span className="font-semibold text-[#111827]">
            {lastVerifiedAt ? formatShortDate(lastVerifiedAt) : "Not yet verified"}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVerifyNoChange}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E8B84B] px-4 text-[13px] font-bold text-[#111827] hover:bg-[#D9A73B]"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Stock checked</span>
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={openAddMedicine}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B3B5C] px-4 text-[13px] font-semibold text-white hover:bg-[#132B43]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Medicine</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[82px] animate-pulse rounded-2xl border border-[#E5E7EB] bg-white"
            />
          ))
        ) : (
          <>
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <p className="text-[12px] font-medium text-[#5B6472]">
                Page SKUs
              </p>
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
          </>
        )}
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6472]" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search brand, generic, or SKU..."
          className="h-12 w-full rounded-full border border-[#E5E7EB] bg-white pr-10 pl-11 text-[14px] text-[#111827] placeholder:text-[#5B6472] focus:border-[#1B3B5C] focus:outline-none"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#5B6472] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {pageError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-[#B42318]"
        >
          {pageError}
        </div>
      )}

      {/* Medicine Rows */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-[74px] animate-pulse rounded-2xl border border-[#E5E7EB] bg-white"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white px-6 py-12 text-center">
          <Package className="mx-auto h-10 w-10 text-[#9CA3AF]" />
          <p className="mt-3 text-[15px] font-semibold text-[#111827]">
            No medicines found
          </p>
          <p className="mt-1 text-[13px] text-[#5B6472]">
            {query
              ? "Try a different brand name, generic salt, or SKU."
              : "Add your first medicine or import a weekly CSV/XLSX sheet."}
          </p>
          {isOwner && !query && (
            <button
              type="button"
              onClick={openAddMedicine}
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B3B5C] px-5 text-[13px] font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Add Medicine</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#F6F7F8]/70 sm:px-5"
            >
              <button
                type="button"
                onClick={() => openStockDrawer(row)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-[15px] font-semibold text-[#111827]">
                    {row.brandName}
                  </p>
                  {row.active === false && (
                    <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6B7280]">
                      Inactive
                    </span>
                  )}
                </div>
                <p className="truncate text-[12px] text-[#5B6472]">
                  {row.genericName} · <span className="tabular">{row.sku}</span>
                  {row.packSize ? ` · ${row.packSize}` : ""}
                </p>
                {(typeof row.ptrPaise === "number" ||
                  typeof row.ptcPaise === "number") && (
                  <p className="tabular mt-0.5 text-[11px] font-medium text-[#1B3B5C]">
                    PTR:{" "}
                    {typeof row.ptrPaise === "number"
                      ? formatPaiseToRupees(row.ptrPaise)
                      : "—"}
                    {" · "}PTC:{" "}
                    {typeof row.ptcPaise === "number"
                      ? formatPaiseToRupees(row.ptcPaise)
                      : "—"}
                  </p>
                )}
              </button>

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div className="text-right">
                  <p
                    className={`tabular text-[16px] font-bold leading-none ${
                      row.quantity > 0 ? "text-[#1B3B5C]" : "text-[#B42318]"
                    }`}
                  >
                    {row.quantity}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-[#5B6472]">
                    {row.quantity > 0 ? "packs" : "out"}
                  </p>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => openEditMedicine(row)}
                    aria-label={`Edit ${row.brandName}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#5B6472] hover:border-[#1B3B5C] hover:text-[#1B3B5C]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openStockDrawer(row)}
                  aria-label={`Adjust stock for ${row.brandName}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F7] text-[#1B3B5C] hover:bg-[#1B3B5C] hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cursor Pagination */}
      {(cursorStack.length > 0 || nextCursor) && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={cursorStack.length === 0 || loading}
            onClick={() => {
              const prevStack = cursorStack.slice(0, -1);
              const prevCursor = cursorStack[cursorStack.length - 1] ?? null;
              setCursorStack(prevStack);
              setCurrentCursor(prevCursor);
            }}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:border-[#1B3B5C] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <span className="tabular text-[13px] font-medium text-[#5B6472]">
            Page {cursorStack.length + 1}
          </span>
          <button
            type="button"
            disabled={!nextCursor || loading}
            onClick={() => {
              setCursorStack((prev) => [...prev, currentCursor]);
              setCurrentCursor(nextCursor);
            }}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:border-[#1B3B5C] disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Stock Adjust / Movement History Drawer */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold text-[#111827]">
                    {selected.brandName}
                  </h2>
                  <p className="text-[12px] text-[#5B6472]">
                    {selected.genericName} · Current:{" "}
                    <strong className="tabular text-[#111827]">
                      {selected.quantity} packs
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close drawer"
                  className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F6F7F8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer tabs */}
              <div className="mt-4 grid grid-cols-2 rounded-full bg-[#F6F7F8] p-1">
                <button
                  type="button"
                  onClick={() => setDrawerTab("stock")}
                  className={`h-9 rounded-full text-[13px] font-semibold ${
                    drawerTab === "stock"
                      ? "bg-white text-[#1B3B5C] shadow-xs"
                      : "text-[#5B6472]"
                  }`}
                >
                  Update Stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab("history");
                    void loadMovements(selected.id);
                  }}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold ${
                    drawerTab === "history"
                      ? "bg-white text-[#1B3B5C] shadow-xs"
                      : "text-[#5B6472]"
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>History</span>
                </button>
              </div>

              {drawerTab === "stock" ? (
                <form onSubmit={handleSaveStock} className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMode("adjust")}
                      className={`h-10 rounded-xl border text-[13px] font-semibold ${
                        mode === "adjust"
                          ? "border-[#1B3B5C] bg-[#EEF3F7] text-[#1B3B5C]"
                          : "border-[#E5E7EB] text-[#5B6472]"
                      }`}
                    >
                      Adjust (+/-)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("set");
                        setValueInput(String(selected.quantity));
                      }}
                      className={`h-10 rounded-xl border text-[13px] font-semibold ${
                        mode === "set"
                          ? "border-[#1B3B5C] bg-[#EEF3F7] text-[#1B3B5C]"
                          : "border-[#E5E7EB] text-[#5B6472]"
                      }`}
                    >
                      Set Exact Count
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease value"
                      onClick={() =>
                        setValueInput((v) =>
                          String((Number.parseInt(v || "0", 10) || 0) - 1)
                        )
                      }
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#111827] hover:bg-[#F6F7F8]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      value={valueInput}
                      onChange={(e) => setValueInput(e.target.value)}
                      className="tabular h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] text-center text-[18px] font-bold text-[#111827] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase value"
                      onClick={() =>
                        setValueInput((v) =>
                          String((Number.parseInt(v || "0", 10) || 0) + 1)
                        )
                      }
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#111827] hover:bg-[#F6F7F8]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Optional reason (e.g., weekly audit, supplier delivery)"
                    maxLength={200}
                    className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[13px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />

                  {drawerError && (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-[12px] font-medium text-[#B42318]">
                      {drawerError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="h-12 w-full rounded-full bg-[#1B3B5C] text-[14px] font-semibold text-white hover:bg-[#132B43] disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Stock Update"}
                  </button>
                </form>
              ) : (
                <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {loadingMovements ? (
                    [1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-14 animate-pulse rounded-xl bg-[#F1F3F5]"
                      />
                    ))
                  ) : movements.length === 0 ? (
                    <p className="py-8 text-center text-[13px] text-[#5B6472]">
                      No stock movement history recorded yet.
                    </p>
                  ) : (
                    movements.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-[12px]"
                      >
                        <div>
                          <p className="font-semibold capitalize text-[#111827]">
                            {m.type} · {m.beforeQty} → {m.afterQty}
                          </p>
                          <p className="text-[#5B6472]">
                            {m.reason || formatShortDate(m.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`tabular font-bold ${
                            m.delta >= 0 ? "text-[#1B3B5C]" : "text-[#B42318]"
                          }`}
                        >
                          {m.delta >= 0 ? `+${m.delta}` : m.delta}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Medicine Modal */}
      <AnimatePresence>
        {showMedModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowMedModal(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-[#E5E7EB]/70 px-6 py-4">
                <h2 className="text-[18px] font-bold text-[#111827]">
                  {editingMed ? "Edit Medicine" : "Add New Medicine"}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowMedModal(false)}
                  aria-label="Close modal"
                  className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F6F7F8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveMedicine} className="custom-scrollbar space-y-3.5 overflow-y-auto px-6 py-5">
                {medError && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                    {medError}
                  </p>
                )}

                {/* Product / Dosage Type selector placed first so all labels adapt immediately */}
                <div>
                  <label
                    htmlFor="med-form-type"
                    className="text-[12px] font-semibold text-[#111827]"
                  >
                    Product / Dosage Type *
                  </label>
                  <SelectDropdown
                    id="med-form-type"
                    className="mt-1"
                    variant="accent"
                    value={medForm.form || "Tablet"}
                    options={DOSAGE_FORM_PRESETS.map((preset) => ({
                      value: preset.value,
                      label: preset.label,
                    }))}
                    onChange={(val) => setMedForm((f) => ({ ...f, form: val }))}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[12px] font-semibold text-[#111827]">
                      {activePreset.brandLabel} *
                    </label>
                    <input
                      required
                      value={medForm.brandName}
                      onChange={(e) =>
                        setMedForm((f) => ({ ...f, brandName: e.target.value }))
                      }
                      placeholder={activePreset.brandPlaceholder}
                      className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-[#111827]">
                      SKU (optional)
                    </label>
                    <input
                      value={medForm.sku}
                      onChange={(e) =>
                        setMedForm((f) => ({ ...f, sku: e.target.value }))
                      }
                      placeholder="KMS-02001"
                      className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#111827]">
                    {activePreset.genericLabel} *
                  </label>
                  <input
                    required
                    value={medForm.genericName}
                    onChange={(e) =>
                      setMedForm((f) => ({ ...f, genericName: e.target.value }))
                    }
                    placeholder={activePreset.genericPlaceholder}
                    className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[12px] font-semibold text-[#111827]">
                      Manufacturer *
                    </label>
                    <input
                      required
                      value={medForm.manufacturer}
                      onChange={(e) =>
                        setMedForm((f) => ({
                          ...f,
                          manufacturer: e.target.value,
                        }))
                      }
                      placeholder={activePreset.manufacturerPlaceholder}
                      className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-[#111827]">
                      {activePreset.packLabel}
                    </label>
                    <input
                      value={medForm.packSize}
                      onChange={(e) =>
                        setMedForm((f) => ({ ...f, packSize: e.target.value }))
                      }
                      placeholder={activePreset.packPlaceholder}
                      className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#111827]">
                    {activePreset.strengthLabel}
                  </label>
                  <input
                    value={medForm.strength}
                    onChange={(e) =>
                      setMedForm((f) => ({ ...f, strength: e.target.value }))
                    }
                    placeholder={activePreset.strengthPlaceholder}
                    className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[12px] font-semibold text-[#111827]">
                      PTR (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={medForm.ptrRupees}
                      onChange={(e) =>
                        setMedForm((f) => ({ ...f, ptrRupees: e.target.value }))
                      }
                      placeholder="24.50"
                      className="tabular mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-[#111827]">
                      PTC (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={medForm.ptcRupees}
                      onChange={(e) =>
                        setMedForm((f) => ({ ...f, ptcRupees: e.target.value }))
                      }
                      placeholder="30.90"
                      className="tabular mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-1 text-[13px] font-medium text-[#111827]">
                  <input
                    type="checkbox"
                    checked={medForm.active}
                    onChange={(e) =>
                      setMedForm((f) => ({ ...f, active: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[#1B3B5C]"
                  />
                  <span>Active (visible on public storefront)</span>
                </label>

                <button
                  type="submit"
                  disabled={medSaving}
                  className="mt-2 h-12 w-full rounded-full bg-[#1B3B5C] text-[14px] font-semibold text-white hover:bg-[#132B43] disabled:opacity-60"
                >
                  {medSaving
                    ? "Saving..."
                    : editingMed
                      ? "Save Changes"
                      : "Create Medicine"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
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

export default function AdminStockPage() {
  return (
    <AdminShell
      title="Stock & Medicines"
      subtitle="Manage inventory, add medicines & track stock history"
    >
      {(user) => <AdminStockContent user={user} />}
    </AdminShell>
  );
}
