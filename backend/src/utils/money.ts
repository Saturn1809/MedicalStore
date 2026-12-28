import { AppError } from "./AppError";

/**
 * Converts a rupee amount (number or decimal string) into exact integer paise.
 */
export function rupeesToPaise(input: number | string): number {
  const str = typeof input === "number" ? input.toString() : input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    throw new AppError(
      400,
      "INVALID_MONEY_AMOUNT",
      "Money amount must be a non-negative number with at most 2 decimal places"
    );
  }

  const parts = str.split(".");
  const rupees = Number.parseInt(parts[0] ?? "0", 10);
  const paiseStr = (parts[1] ?? "").padEnd(2, "0");
  const paise = Number.parseInt(paiseStr, 10);

  return rupees * 100 + paise;
}

/**
 * Formats integer paise into a 2-decimal rupee string.
 */
export function paiseToRupees(paise: number): string {
  if (!Number.isInteger(paise) || paise < 0) {
    throw new AppError(
      400,
      "INVALID_MONEY_AMOUNT",
      "Paise must be a non-negative integer"
    );
  }
  const whole = Math.floor(paise / 100);
  const rem = (paise % 100).toString().padStart(2, "0");
  return `${whole}.${rem}`;
}
