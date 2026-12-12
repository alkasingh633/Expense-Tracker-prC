import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { transactionFormSchema } from "@/components/transactions/TransactionForm";
import { TransactionForm } from "@/components/transactions/TransactionForm";

import { getHomeRedirect } from "./authRouting";
import { formatCompact, formatCurrency, formatDate } from "./format";
import { parseTransactionFilters, updateTransactionFilter } from "./transactionFilters";

describe("format helpers", () => {
  it("formats money in INR by default", () => expect(formatCurrency(1234.5)).toBe("₹1,234.50"));
  it("formats dates and compact amounts", () => {
    expect(formatDate("2026-12-10T00:00:00.000Z")).toContain("2026");
    expect(formatCompact(150000)).toContain("L");
  });
});

describe("transaction form validation", () => {
  const base = { title: "Lunch", amount: 10, category: "Food", type: "expense", date: "2026-12-10", paymentMethod: "cash", description: "" };
  it("accepts a valid transaction", () => expect(transactionFormSchema.safeParse(base).success).toBe(true));
  it("rejects zero and negative amounts", () => {
    expect(transactionFormSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(transactionFormSchema.safeParse({ ...base, amount: -3 }).success).toBe(false);
  });
  it("shows inline validation feedback before saving", async () => {
    const user = userEvent.setup();
    render(<TransactionForm />);
    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    expect(await screen.findByText("Amount must be greater than zero")).toBeTruthy();
  });
});

describe("transaction URL filters", () => {
  it("parses shareable query values with safe defaults", () => expect(parseTransactionFilters("?page=3&search=rent&type=expense&category=Rent")).toEqual({ page: 3, search: "rent", type: "expense", category: "Rent", date: "" }));
  it("resets pagination after filter changes", () => expect(updateTransactionFilter("page=4&type=expense", "category", "Food")).toBe("type=expense&category=Food"));
});

describe("root auth redirect", () => {
  it("routes verified users to the dashboard and guests to login", () => {
    expect(getHomeRedirect(true)).toBe("/dashboard");
    expect(getHomeRedirect(false)).toBe("/login");
  });
});
