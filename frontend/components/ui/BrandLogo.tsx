interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Refined geometric brand emblem for Kanpur Medical Store:
 * clean rounded-square medical shield with balanced negative-space cross and amber seal.
 */
export function BrandLogo({ size = "md", className = "" }: BrandLogoProps) {
  const dims =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-14 w-14"
      : "h-9 w-9";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${dims} ${className}`}
    >
      <rect width="40" height="40" rx="11" fill="#1B3B5C" />
      <rect x="17" y="9" width="6" height="22" rx="2.5" fill="#FFFFFF" />
      <rect x="9" y="17" width="22" height="6" rx="2.5" fill="#FFFFFF" />
      <circle cx="31" cy="9" r="3" fill="#E8B84B" />
    </svg>
  );
}
