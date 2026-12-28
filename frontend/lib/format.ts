import { StoreAddress } from "./types";

/**
 * Formats integer paise to INR string with the rupee symbol (₹).
 */
export function formatPaiseToRupees(paise: number): string {
  const rupees = (paise / 100).toFixed(2);
  return `₹${rupees}`;
}

/**
 * Formats an ISO date string into a calm Indian display date (e.g., 24 Dec 2026).
 */
export function formatShortDate(iso: string | null): string {
  if (!iso) return "Not yet verified";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not yet verified";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Builds a single-line premises address string.
 */
export function formatAddress(address: StoreAddress): string {
  const parts = [address.line1];
  if (address.line2) parts.push(address.line2);
  parts.push(`${address.city}, ${address.district} - ${address.pincode}`);
  return parts.join(", ");
}

/**
 * Builds a safe Google Maps search link from the store premises address.
 */
export function buildDirectionsUrl(name: string, address: StoreAddress): string {
  const query = `${name}, ${formatAddress(address)}, Uttar Pradesh`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
