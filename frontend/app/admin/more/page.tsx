"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileBadge2,
  QrCode,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { apiRequest } from "@/lib/api/client";
import type { PublicStoreDisclosure } from "@/lib/types";

export default function AdminMorePage() {
  const [store, setStore] = useState<PublicStoreDisclosure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ store: PublicStoreDisclosure }>("/store")
      .then((res) => {
        if (!active) return;
        setStore(res.data.store);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Sign in at /admin/login to view live store settings.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminShell
      title="Store & Settings"
      subtitle="Licences, pharmacist consent, staff & counter QR"
      role="owner"
    >
      {error && (
        <div className="mb-4 rounded-2xl border border-[#1B3B5C]/20 bg-[#EEF3F7] px-4 py-3 text-[13px] text-[#1B3B5C]">
          {error}{" "}
          <Link href="/admin/login" className="font-bold underline">
            Sign in
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold text-[#111827]">
                Store Profile
              </h2>
              <p className="text-[12px] text-[#5B6472]">
                {loading ? "Loading..." : (store?.name ?? "Unavailable")}
              </p>
            </div>
          </div>
          {store && (
            <p className="mt-3 text-[13px] leading-relaxed text-[#5B6472]">
              Type:{" "}
              <strong className="capitalize text-[#111827]">{store.type}</strong>
              <br />
              Public quantities:{" "}
              <strong className="text-[#111827]">
                {store.settings.showQuantity ? "Shown" : "In stock / Out only"}
              </strong>
            </p>
          )}
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
              <FileBadge2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold text-[#111827]">
                UP FSDA Licences
              </h2>
              <p className="text-[12px] text-[#5B6472]">
                Holder: {loading ? "Loading..." : (store?.licenceHolder.name ?? "—")}
              </p>
            </div>
          </div>
          <p className="tabular mt-3 text-[13px] text-[#5B6472]">
            {store?.licences.length
              ? store.licences.map((l) => l.number).join(" · ")
              : "—"}
          </p>
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
              <UserCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold text-[#111827]">
                Appointed Pharmacist
              </h2>
              <p className="text-[12px] text-[#5B6472]">
                {loading
                  ? "Loading..."
                  : (store?.pharmacist?.name ?? "Not assigned")}
              </p>
            </div>
          </div>
          <p className="tabular mt-3 text-[13px] text-[#5B6472]">
            Reg. No.: {store?.pharmacist?.registrationNumber ?? "—"} · Photo
            shown once consent is recorded.
          </p>
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold text-[#111827]">
                Staff Accounts
              </h2>
              <p className="text-[12px] text-[#5B6472]">
                One account per person, role-gated
              </p>
            </div>
          </div>
          <p className="mt-3 text-[13px] text-[#5B6472]">
            Staff can update stock and verify counts. Only owners can manage
            imports, settings, and users.
          </p>
        </div>
      </div>

      {/* Counter QR Card */}
      <div className="mt-6 flex flex-col items-start justify-between gap-5 rounded-3xl bg-[#1B3B5C] p-6 text-white sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8B84B] text-[#111827]">
            <QrCode className="h-8 w-8" />
          </span>
          <div>
            <h2 className="text-[18px] font-bold">Counter Verification QR</h2>
            <p className="mt-1 text-[13px] text-white/85">
              Display your public disclosure link at the pharmacy counter so
              patients can verify licence and stock details in one scan.
            </p>
          </div>
        </div>

        <Link
          href="/licence"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#1B3B5C] hover:bg-[#EEF3F7]"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Preview Public Page</span>
        </Link>
      </div>
    </AdminShell>
  );
}
