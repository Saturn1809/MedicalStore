"use client";

import { useState } from "react";
import { CheckCircle2, FileSpreadsheet, UploadCloud } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/lib/api/client";

interface ImportPreviewCounts {
  total: number;
  create: number;
  update: number;
  unchanged: number;
  invalid: number;
  zeroed: number;
}

export default function AdminImportsPage() {
  const [mode, setMode] = useState<"partial" | "snapshot">("partial");
  const [file, setFile] = useState<File | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [counts, setCounts] = useState<ImportPreviewCounts | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    setStatus(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", mode);
      const res = await apiRequest<{
        import: { id: string; counts: ImportPreviewCounts };
      }>("/imports", {
        method: "POST",
        body: formData,
      });
      setPreviewId(res.data.import.id);
      setCounts(res.data.import.counts);
      setStatus("Preview ready — review counts before committing.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Upload failed. Check backend connection and file format."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCommit = async () => {
    if (!previewId) return;
    if (mode === "snapshot" && confirmText.trim().toUpperCase() !== "SNAPSHOT") {
      setError('Type "SNAPSHOT" to confirm zeroing missing SKUs.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/imports/${previewId}/commit`, {
        method: "POST",
        body: JSON.stringify({
          confirmSnapshot: mode === "snapshot" ? true : undefined,
        }),
      });
      setStatus("Import committed successfully. Live storefront updated.");
      setPreviewId(null);
      setCounts(null);
      setFile(null);
      setConfirmText("");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Commit failed."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Bulk Import"
      subtitle="Upload weekly CSV or XLSX inventory sheets"
      role="owner"
    >
      <form
        onSubmit={handleUpload}
        className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-7"
      >
        <div className="grid grid-cols-2 rounded-full bg-[#F6F7F8] p-1 sm:max-w-sm">
          <button
            type="button"
            onClick={() => setMode("partial")}
            className={`h-10 rounded-full text-[13px] font-semibold ${
              mode === "partial" ? "bg-[#1B3B5C] text-white" : "text-[#5B6472]"
            }`}
          >
            Partial update
          </button>
          <button
            type="button"
            onClick={() => setMode("snapshot")}
            className={`h-10 rounded-full text-[13px] font-semibold ${
              mode === "snapshot" ? "bg-[#1B3B5C] text-white" : "text-[#5B6472]"
            }`}
          >
            Full snapshot
          </button>
        </div>

        <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1B3B5C]/30 bg-[#EEF3F7]/50 px-4 py-10 text-center transition-colors hover:border-[#1B3B5C]">
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="sr-only"
          />
          {file ? (
            <>
              <FileSpreadsheet className="h-10 w-10 text-[#1B3B5C]" />
              <p className="mt-2 text-[15px] font-semibold text-[#111827]">
                {file.name}
              </p>
              <p className="mt-0.5 text-[12px] text-[#1B3B5C]">
                Tap to choose another file
              </p>
            </>
          ) : (
            <>
              <UploadCloud className="h-10 w-10 text-[#1B3B5C]" />
              <p className="mt-2 text-[15px] font-semibold text-[#111827]">
                Tap to select CSV or XLSX
              </p>
              <p className="mt-0.5 text-[12px] text-[#5B6472]">
                Max 5 MB · up to 20,000 rows · processed in memory
              </p>
            </>
          )}
        </label>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-[13px] font-medium text-[#B42318]">
            {error}
          </p>
        )}

        {status && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#EEF3F7] px-4 py-2.5 text-[13px] font-medium text-[#1B3B5C]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{status}</span>
          </p>
        )}

        <button
          type="submit"
          disabled={!file || busy}
          className="mt-5 h-12 w-full rounded-full bg-[#1B3B5C] text-[15px] font-semibold text-white hover:bg-[#132B43] disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#5B6472] sm:w-auto sm:px-8"
        >
          {busy ? "Processing..." : "Generate Preview"}
        </button>
      </form>

      {counts && previewId && (
        <div className="mt-6 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-7">
          <h2 className="text-[18px] font-bold text-[#111827]">
            Import Preview
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Total", counts.total],
              ["Create", counts.create],
              ["Update", counts.update],
              ["Unchanged", counts.unchanged],
              ["Invalid", counts.invalid],
              ["Zeroed", counts.zeroed],
            ].map(([label, val]) => (
              <div
                key={label as string}
                className="rounded-xl bg-[#F6F7F8] p-3 text-center"
              >
                <p className="text-[12px] text-[#5B6472]">{label}</p>
                <p className="tabular mt-0.5 text-[20px] font-bold text-[#111827]">
                  {val}
                </p>
              </div>
            ))}
          </div>

          {mode === "snapshot" && (
            <div className="mt-5">
              <label
                htmlFor="confirm-snapshot"
                className="block text-[13px] font-semibold text-[#111827]"
              >
                Type SNAPSHOT to confirm setting missing SKUs to 0
              </label>
              <input
                id="confirm-snapshot"
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="SNAPSHOT"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-4 text-[14px] uppercase focus:border-[#1B3B5C] focus:outline-none sm:max-w-xs"
              />
            </div>
          )}

          <button
            type="button"
            disabled={busy || (mode === "snapshot" && counts.invalid > 0)}
            onClick={handleCommit}
            className="mt-5 h-12 w-full rounded-full bg-[#E8B84B] text-[15px] font-semibold text-[#111827] hover:bg-[#D9A73A] disabled:opacity-50 sm:w-auto sm:px-8"
          >
            Commit Import
          </button>
        </div>
      )}
    </AdminShell>
  );
}
