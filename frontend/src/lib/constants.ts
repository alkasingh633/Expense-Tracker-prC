import {
  BookOpen,
  Bus,
  CircleEllipsis,
  Clapperboard,
  HeartPulse,
  House,
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  Wallet,
} from "lucide-react";

export const categories = [
  { name: "Food", icon: Utensils, color: "var(--chart-1)" },
  { name: "Shopping", icon: ShoppingBag, color: "var(--chart-2)" },
  { name: "Travel", icon: Bus, color: "var(--chart-3)" },
  { name: "Bills", icon: Wallet, color: "var(--chart-4)" },
  { name: "Entertainment", icon: Clapperboard, color: "var(--chart-5)" },
  { name: "Health", icon: HeartPulse, color: "var(--chart-1)" },
  { name: "Education", icon: BookOpen, color: "var(--chart-2)" },
  { name: "Groceries", icon: ShoppingBasket, color: "var(--chart-3)" },
  { name: "Rent", icon: House, color: "var(--chart-4)" },
  { name: "Other", icon: CircleEllipsis, color: "var(--chart-5)" },
] as const;

export const paymentMethods = [
  "cash",
  "card",
  "upi",
  "bank_transfer",
  "other",
] as const;
export const typeLabels = { income: "Income", expense: "Expense" } as const;
