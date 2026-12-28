"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  FileBadge2,
  Plus,
  QrCode,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { AdminShell, type AdminAuthUser } from "@/components/admin/AdminShell";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ApiClientError, apiRequest } from "@/lib/api/client";
import type { PublicStoreDisclosure } from "@/lib/types";

const PHARMACY_TYPE_OPTIONS = [
  {
    value: "retail",
    label: "Retail Pharmacy",
    description: "Standard UP FSDA retail disclosure",
  },
  {
    value: "hospital",
    label: "Hospital Pharmacy",
    description: "Includes PTR & PTC pricing disclosure",
  },
] as const;

interface LicenceDraft {
  number: string;
  form: string;
  validUntil: string;
}

interface MediaSignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: readonly string[];
  maxBytes: number;
  signature: string;
}

interface PharmacistPhotoRef {
  publicId: string;
  version: number;
}

function toDateInput(iso: string): string {
  return iso ? iso.slice(0, 10) : "2030-03-31";
}

function AdminStoreContent({ user }: { user: AdminAuthUser }) {
  const isOwner = user.role === "owner";

  const [store, setStore] = useState<PublicStoreDisclosure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Store form state
  const [name, setName] = useState("");
  const [type, setType] = useState<"retail" | "hospital">("retail");
  const [licenceHolder, setLicenceHolder] = useState("");
  const [phone, setPhone] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [pincode, setPincode] = useState("");
  const [showQuantity, setShowQuantity] = useState(false);
  const [licences, setLicences] = useState<LicenceDraft[]>([]);
  const [savingStore, setSavingStore] = useState(false);

  // Pharmacist form state
  const [phName, setPhName] = useState("");
  const [phReg, setPhReg] = useState("");
  const [phConsent, setPhConsent] = useState(false);
  const [phPhotoRef, setPhPhotoRef] = useState<PharmacistPhotoRef | null>(null);
  const [phPhotoPreview, setPhPhotoPreview] = useState<string | null>(null);
  const [phPhotoChanged, setPhPhotoChanged] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingPh, setSavingPh] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let active = true;
    apiRequest<{ store: PublicStoreDisclosure }>("/store")
      .then((res) => {
        if (!active) return;
        const s = res.data.store;
        setStore(s);
        setName(s.name);
        setType(s.type);
        setLicenceHolder(s.licenceHolder.name);
        setPhone(s.phone);
        setWebsiteUrl(s.websiteUrl ?? "");
        setLine1(s.address.line1);
        setLine2(s.address.line2 ?? "");
        setCity(s.address.city);
        setDistrict(s.address.district);
        setPincode(s.address.pincode);
        setShowQuantity(s.settings.showQuantity);
        setLicences(
          s.licences.map((l) => ({
            number: l.number,
            form: l.form,
            validUntil: toDateInput(l.validUntil),
          }))
        );
        setPhName(s.pharmacist?.name ?? "");
        setPhReg(s.pharmacist?.registrationNumber ?? "");
        setPhPhotoRef(
          s.pharmacist?.photo
            ? {
                publicId: s.pharmacist.photo.publicId,
                version: s.pharmacist.photo.version,
              }
            : null
        );
        setPhPhotoPreview(s.pharmacist?.photo?.url ?? null);
        setPhPhotoChanged(false);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load store settings."
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    setSavingStore(true);
    setError(null);

    try {
      const payload = {
        name: name.trim(),
        type,
        licenceHolder: { name: licenceHolder.trim() },
        phone: phone.trim(),
        websiteUrl: websiteUrl.trim() || undefined,
        address: {
          line1: line1.trim(),
          line2: line2.trim() || undefined,
          city: city.trim(),
          district: district.trim(),
          pincode: pincode.trim(),
        },
        settings: { showQuantity },
        licences: licences
          .filter((l) => l.number.trim() && l.form.trim() && l.validUntil)
          .map((l) => ({
            number: l.number.trim(),
            form: l.form.trim(),
            validUntil: new Date(`${l.validUntil}T00:00:00.000Z`).toISOString(),
          })),
      };

      const res = await apiRequest<{ store: PublicStoreDisclosure }>("/store", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setStore(res.data.store);
      showToast("Store settings saved");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to save store settings."
      );
    } finally {
      setSavingStore(false);
    }
  };

  const handlePharmacistPhotoPick = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !isOwner) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Pharmacist photo must be 2 MB or smaller.");
      return;
    }

    setUploadingPhoto(true);
    setError(null);
    try {
      const sigRes = await apiRequest<MediaSignatureResponse>(
        "/media/signature",
        {
          method: "POST",
          body: JSON.stringify({ purpose: "pharmacist" }),
        }
      );
      const sig = sigRes.data;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("signature", sig.signature);
      formData.append("folder", sig.folder);
      formData.append("allowed_formats", sig.allowedFormats.join(","));

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`,
        { method: "POST", body: formData }
      );
      if (!uploadRes.ok) {
        throw new Error("Photo upload failed.");
      }

      const uploaded = (await uploadRes.json()) as {
        public_id: string;
        version: number;
        secure_url: string;
      };
      setPhPhotoRef({
        publicId: uploaded.public_id,
        version: uploaded.version,
      });
      setPhPhotoPreview(uploaded.secure_url);
      setPhPhotoChanged(true);
      showToast("Photo uploaded — click Update Pharmacist to save");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.code === "MEDIA_NOT_CONFIGURED"
            ? "Photo upload is not configured on the server yet (Cloudinary keys missing). You can still save pharmacist details without a photo."
            : err.message
          : "Could not upload pharmacist photo right now."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSavePharmacist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    setSavingPh(true);
    setError(null);

    try {
      await apiRequest("/pharmacist", {
        method: "PUT",
        body: JSON.stringify({
          name: phName.trim(),
          registrationNumber: phReg.trim(),
          photoConsentGiven: phConsent,
          ...(phPhotoChanged ? { photo: phPhotoRef } : {}),
        }),
      });
      setPhPhotoChanged(false);
      showToast("Pharmacist details updated");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update pharmacist details."
      );
    } finally {
      setSavingPh(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-72 animate-pulse rounded-3xl border border-[#E5E7EB] bg-white" />
        <div className="h-48 animate-pulse rounded-3xl border border-[#E5E7EB] bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-[#B42318]"
        >
          {error}
        </div>
      )}

      {/* Store Profile & UP FSDA Licences */}
      <form
        onSubmit={handleSaveStore}
        className="space-y-5 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[17px] font-bold text-[#111827]">
              Store Profile &amp; UP FSDA Licences
            </h2>
            <p className="text-[12px] text-[#5B6472]">
              Slug: <span className="font-mono">{store?.slug ?? "—"}</span>
              {!isOwner && " · Read-only for staff accounts"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              Store Name *
            </label>
            <input
              required
              disabled={!isOwner}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label
              htmlFor="pharmacy-type"
              className="text-[12px] font-semibold text-[#111827]"
            >
              Pharmacy Type *
            </label>
            <SelectDropdown
              id="pharmacy-type"
              className="mt-1"
              disabled={!isOwner}
              value={type}
              options={PHARMACY_TYPE_OPTIONS}
              onChange={(val) => setType(val)}
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              Licence Holder Name *
            </label>
            <input
              required
              disabled={!isOwner}
              value={licenceHolder}
              onChange={(e) => setLicenceHolder(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              Phone Number *
            </label>
            <input
              required
              disabled={!isOwner}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="tabular mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="text-[12px] font-semibold text-[#111827]">
            Public Website URL
          </label>
          <input
            type="url"
            disabled={!isOwner}
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://www.kanpurmedicalstore.in"
            className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
          />
        </div>

        {/* Address */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-[12px] font-semibold text-[#111827]">
              Premises Address Line 1 *
            </label>
            <input
              required
              disabled={!isOwner}
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[12px] font-semibold text-[#111827]">
              Address Line 2 (landmark)
            </label>
            <input
              disabled={!isOwner}
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              City *
            </label>
            <input
              required
              disabled={!isOwner}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              District *
            </label>
            <input
              required
              disabled={!isOwner}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              Pincode *
            </label>
            <input
              required
              disabled={!isOwner}
              pattern="[1-9][0-9]{5}"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="tabular mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        {/* Licences */}
        <div className="space-y-3 border-t border-[#E5E7EB] pt-4">
          <div className="flex items-center justify-between">
            <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[#111827]">
              <FileBadge2 className="h-4 w-4 text-[#1B3B5C]" />
              Drug Licences
            </p>
            {isOwner && (
              <button
                type="button"
                onClick={() =>
                  setLicences((prev) => [
                    ...prev,
                    { number: "", form: "Form 20 (Retail)", validUntil: "2030-03-31" },
                  ])
                }
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#EEF3F7] px-3 text-[12px] font-semibold text-[#1B3B5C]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Licence
              </button>
            )}
          </div>

          {licences.map((lic, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-2xl bg-[#F6F7F8] p-3 sm:grid-cols-12"
            >
              <input
                required
                disabled={!isOwner}
                placeholder="Licence number"
                value={lic.number}
                onChange={(e) =>
                  setLicences((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, number: e.target.value } : item
                    )
                  )
                }
                className="tabular h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-[13px] sm:col-span-5"
              />
              <input
                required
                disabled={!isOwner}
                placeholder="Form 20 (Retail)"
                value={lic.form}
                onChange={(e) =>
                  setLicences((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, form: e.target.value } : item
                    )
                  )
                }
                className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-[13px] sm:col-span-4"
              />
              <div className="flex items-center gap-2 sm:col-span-3">
                <input
                  type="date"
                  required
                  disabled={!isOwner}
                  value={lic.validUntil}
                  onChange={(e) =>
                    setLicences((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, validUntil: e.target.value } : item
                      )
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-[12px]"
                />
                {isOwner && licences.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove licence"
                    onClick={() =>
                      setLicences((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#B42318] hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#111827]">
          <input
            type="checkbox"
            disabled={!isOwner}
            checked={showQuantity}
            onChange={(e) => setShowQuantity(e.target.checked)}
            className="h-4 w-4 rounded accent-[#1B3B5C]"
          />
          <span>Show exact pack quantities publicly (unchecked = In stock / Out only)</span>
        </label>

        {isOwner && (
          <button
            type="submit"
            disabled={savingStore}
            className="h-11 rounded-full bg-[#1B3B5C] px-7 text-[14px] font-semibold text-white hover:bg-[#132B43] disabled:opacity-60"
          >
            {savingStore ? "Saving..." : "Save Store Profile"}
          </button>
        )}
      </form>

      {/* Appointed Pharmacist */}
      <form
        onSubmit={handleSavePharmacist}
        className="space-y-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
            <UserCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[17px] font-bold text-[#111827]">
              Appointed Registered Pharmacist
            </h2>
            <p className="text-[12px] text-[#5B6472]">
              Displayed publicly for UP FSDA compliance verification
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              Pharmacist Name *
            </label>
            <input
              required
              disabled={!isOwner}
              value={phName}
              onChange={(e) => setPhName(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[#111827]">
              UPPC Registration Number *
            </label>
            <input
              required
              disabled={!isOwner}
              value={phReg}
              onChange={(e) => setPhReg(e.target.value)}
              className="tabular mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 text-[14px] focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        {/* Optional pharmacist photo upload */}
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F6F7F8]/60 p-4">
          <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
            {phPhotoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={phPhotoPreview}
                alt="Pharmacist preview"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <Camera className="h-6 w-6 text-[#9CA3AF]" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[13px] font-semibold text-[#111827]">
              Pharmacist Photograph{" "}
              <span className="font-normal text-[#5B6472]">(optional)</span>
            </p>
            <p className="text-[12px] text-[#5B6472]">
              JPG, PNG, or WebP up to 2 MB. Shown publicly only when display
              consent is checked below.
            </p>

            {isOwner && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#1B3B5C]/30 bg-white px-4 text-[12px] font-semibold text-[#1B3B5C] transition-colors hover:border-[#1B3B5C] hover:bg-[#EEF3F7]">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto}
                    onChange={(e) => void handlePharmacistPhotoPick(e)}
                    className="sr-only"
                  />
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {uploadingPhoto
                      ? "Uploading..."
                      : phPhotoPreview
                        ? "Change Photo"
                        : "Upload Photo"}
                  </span>
                </label>

                {phPhotoPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhPhotoRef(null);
                      setPhPhotoPreview(null);
                      setPhPhotoChanged(true);
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[12px] font-semibold text-[#B42318] hover:bg-red-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#111827]">
          <input
            type="checkbox"
            disabled={!isOwner}
            checked={phConsent}
            onChange={(e) => setPhConsent(e.target.checked)}
            className="h-4 w-4 rounded accent-[#1B3B5C]"
          />
          <span>Pharmacist photo display consent recorded</span>
        </label>

        {isOwner && (
          <button
            type="submit"
            disabled={savingPh}
            className="h-11 rounded-full bg-[#1B3B5C] px-7 text-[14px] font-semibold text-white hover:bg-[#132B43] disabled:opacity-60"
          >
            {savingPh ? "Saving..." : "Update Pharmacist"}
          </button>
        )}
      </form>

      {/* Counter QR Card */}
      <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-[#1B3B5C] p-6 text-white sm:flex-row sm:items-center">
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

export default function AdminMorePage() {
  return (
    <AdminShell
      title="Store & Settings"
      subtitle="Licences, premises, pharmacist consent & counter QR"
    >
      {(user) => <AdminStoreContent user={user} />}
    </AdminShell>
  );
}
