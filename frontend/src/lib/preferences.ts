export type Preferences = {
  currency: "INR" | "USD" | "EUR" | "GBP";
  locale: "en-IN" | "en-US" | "en-GB";
  defaultPage: "dashboard" | "transactions";
  theme: "light" | "dark" | "system";
};

const storageKey = "expense-tracker-preferences";
const defaults: Preferences = {
  currency: "INR",
  locale: "en-IN",
  defaultPage: "dashboard",
  theme: "system",
};

export function getPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaults;
    const value = JSON.parse(raw) as Partial<Preferences>;
    return {
      currency: ["INR", "USD", "EUR", "GBP"].includes(value.currency || "")
        ? (value.currency as Preferences["currency"])
        : defaults.currency,
      locale: ["en-IN", "en-US", "en-GB"].includes(value.locale || "")
        ? (value.locale as Preferences["locale"])
        : defaults.locale,
      defaultPage:
        value.defaultPage === "transactions" ? "transactions" : "dashboard",
      theme: ["light", "dark", "system"].includes(value.theme || "")
        ? (value.theme as Preferences["theme"])
        : defaults.theme,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(preferences: Preferences) {
  localStorage.setItem(storageKey, JSON.stringify(preferences));
}
