import type { Summary } from "../types";
import type { Paginated, Transaction } from "../types";
import API from "./api";

export type ExpenseQuery = {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  category?: string;
  paymentMethod?: string;
  from?: string;
  to?: string;
  sort?: "date" | "-date" | "amount" | "-amount";
};

export async function getExpensePage(
  query: ExpenseQuery,
): Promise<Paginated<Transaction>> {
  const response = await API.get<Paginated<Transaction>>("/expenses", {
    params: query,
  });
  return response.data;
}

export async function getExpenseSummary(
  query: Pick<ExpenseQuery, "from" | "to"> = {},
): Promise<Summary> {
  const response = await API.get<Summary>("/expenses/summary", {
    params: query,
  });
  return response.data;
}

export async function addExpense(expenseData: Partial<Transaction>) {
  const response = await API.post<{ expense: Transaction }>(
    "/expenses",
    expenseData,
  );
  return response.data.expense;
}

export async function updateExpense(
  id: string,
  expenseData: Partial<Transaction>,
) {
  const response = await API.put<{ expense: Transaction }>(
    `/expenses/${id}`,
    expenseData,
  );
  return response.data.expense;
}

export async function deleteExpense(id: string) {
  const response = await API.delete(`/expenses/${id}`);
  return response.data;
}
