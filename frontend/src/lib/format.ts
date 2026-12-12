import { getPreferences } from "@/lib/preferences";

export function formatCurrency(
  value: number,
  currency?: string,
  locale?: string,
) {
  const preferences = getPreferences();
  return new Intl.NumberFormat(locale || preferences.locale, {
    style: "currency",
    currency: currency || preferences.currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(value: string | Date, locale?: string) {
  return new Intl.DateTimeFormat(locale || getPreferences().locale, {
    dateStyle: "medium",
  }).format(new Date(value));
}

export function formatCompact(value: number, locale?: string) {
  return new Intl.NumberFormat(locale || getPreferences().locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}
