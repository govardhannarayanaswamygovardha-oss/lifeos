export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  locale: string;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: "INR", symbol: "₹", name: "Indian Rupee (INR)", locale: "en-IN" },
  { code: "USD", symbol: "$", name: "US Dollar (USD)", locale: "en-US" },
  { code: "EUR", symbol: "€", name: "Euro (EUR)", locale: "de-DE" },
  { code: "GBP", symbol: "£", name: "British Pound (GBP)", locale: "en-GB" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham (AED)", locale: "en-AE" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar (SGD)", locale: "en-SG" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen (JPY)", locale: "ja-JP" },
];

export function getCurrencyMeta(code?: string | null): CurrencyOption {
  const normalized = (code || "INR").toUpperCase();
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === normalized) ??
    SUPPORTED_CURRENCIES[0]
  );
}

export function formatCurrency(
  amount: number,
  currencyCode = "INR",
  options?: { compact?: boolean; decimals?: number }
): string {
  const meta = getCurrencyMeta(currencyCode);
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  try {
    return new Intl.NumberFormat(meta.locale, {
      style: "currency",
      currency: meta.code,
      notation: options?.compact ? "compact" : "standard",
      maximumFractionDigits:
        options?.decimals ?? (meta.code === "JPY" ? 0 : 2),
      minimumFractionDigits:
        options?.compact ? 0 : options?.decimals ?? 0,
    }).format(safeAmount);
  } catch {
    return `${meta.symbol}${safeAmount.toFixed(2)}`;
  }
}
