export type TransactionFilters = {
  page: number;
  pageSize: 10 | 25 | 50;
  search: string;
  type: string;
  category: string;
  paymentMethod: string;
  from: string;
  to: string;
  sort: "date" | "-date" | "amount" | "-amount";
};

export function parseTransactionFilters(search: string): TransactionFilters {
  const params = new URLSearchParams(search);
  const requestedPageSize = Number(params.get("limit"));
  const sortOptions = ["date", "-date", "amount", "-amount"] as const;
  const requestedSort = params.get("sort");
  return {
    page: Math.max(1, Number(params.get("page")) || 1),
    pageSize: ([10, 25, 50] as const).includes(
      requestedPageSize as 10 | 25 | 50,
    )
      ? (requestedPageSize as 10 | 25 | 50)
      : 10,
    search: params.get("search") || "",
    type: params.get("type") || "all",
    category: params.get("category") || "all",
    paymentMethod: params.get("paymentMethod") || "all",
    from: params.get("from") || params.get("date") || "",
    to: params.get("to") || params.get("date") || "",
    sort: sortOptions.find((sort) => sort === requestedSort) || "-date",
  };
}

export function updateTransactionFilter(
  search: string,
  key: string,
  value: string,
): string {
  const params = new URLSearchParams(search);
  if (value && value !== "all") params.set(key, value);
  else params.delete(key);
  if (key !== "page") params.delete("page");
  return params.toString();
}
