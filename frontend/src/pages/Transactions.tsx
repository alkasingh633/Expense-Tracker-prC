import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  format,
  parseISO,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
} from "date-fns";
import {
  ArrowDownRight,
  ArrowUpRight,
  Copy,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getCoreRowModel, useReactTable } from "@tanstack/react-table";

import { TransactionForm } from "@/components/transactions/TransactionForm";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { categories, paymentMethods } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  parseTransactionFilters,
  updateTransactionFilter,
} from "@/lib/transactionFilters";
import API from "@/services/api";
import {
  addExpense,
  deleteExpense,
  getExpensePage,
  getExpenseSummary,
} from "@/services/expenseService";
import type { Transaction } from "@/types";

export default function Transactions() {
  usePageTitle("Transactions");
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  const isMobile = useIsMobile();
  const {
    page,
    pageSize,
    search,
    type,
    category,
    paymentMethod,
    from,
    to,
    sort,
  } = parseTransactionFilters(params.toString());
  const [searchDraft, setSearchDraft] = useState(search);
  const [edit, setEdit] = useState<Transaction | undefined>();
  const [selected, setSelected] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const query = useMemo(
    () => ({
      page,
      limit: pageSize,
      sort,
      ...(search && { search }),
      ...(type !== "all" && { type }),
      ...(category !== "all" && { category }),
      ...(paymentMethod !== "all" && { paymentMethod }),
      ...(from && { from }),
      ...(to && { to }),
    }),
    [page, pageSize, search, type, category, paymentMethod, from, to, sort],
  );
  const list = useQuery({
    queryKey: ["expenses", query],
    queryFn: () => getExpensePage(query),
  });
  const summary = useQuery({
    queryKey: ["expense-summary", from, to],
    queryFn: () =>
      getExpenseSummary({ ...(from && { from }), ...(to && { to }) }),
  });
  const rows = list.data?.data || [];
  const pagination = list.data?.pagination;
  const table = useReactTable({
    data: rows,
    columns: [
      { accessorKey: "date" },
      { accessorKey: "title" },
      { accessorKey: "amount" },
    ],
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: pagination?.total || 0,
  });
  const dialog = params.get("new") === "1" || Boolean(edit);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (searchDraft.trim()) next.set("search", searchDraft.trim());
      else next.delete("search");
      if (next.toString() !== params.toString()) {
        next.delete("page");
        setParams(next, { replace: true });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchDraft, params, setParams]);

  const change = (key: string, value: string) => {
    setParams(updateTransactionFilter(params.toString(), key, value), {
      replace: true,
    });
  };
  const changeRange = (rangeFrom?: Date, rangeTo?: Date) => {
    const next = new URLSearchParams(params);
    next.delete("date");
    if (rangeFrom) next.set("from", format(rangeFrom, "yyyy-MM-dd"));
    else next.delete("from");
    if (rangeTo) next.set("to", format(rangeTo, "yyyy-MM-dd"));
    else next.delete("to");
    next.delete("page");
    setParams(next, { replace: true });
  };
  const selectedCategories = category === "all" ? [] : category.split(",");
  const toggleCategory = (name: string) => {
    const next = selectedCategories.includes(name)
      ? selectedCategories.filter((item) => item !== name)
      : [...selectedCategories, name];
    change("category", next.join(","));
  };
  const closeForm = () => {
    setEdit(undefined);
    const next = new URLSearchParams(params);
    next.delete("new");
    next.delete("newType");
    setParams(next, { replace: true });
  };
  const transactionForm = (
    <TransactionForm
      transaction={edit}
      defaultType={params.get("newType") === "income" ? "income" : "expense"}
      onSaved={() => {
        void client.invalidateQueries({ queryKey: ["expenses"] });
        closeForm();
      }}
    />
  );
  const remove = async () => {
    if (!deleteTarget) return;
    const target = rows.find((row) => row._id === deleteTarget);
    try {
      await deleteExpense(deleteTarget);
      await client.invalidateQueries({ queryKey: ["expenses"] });
      setDeleteTarget(null);
      toast.success("Transaction deleted", {
        action: target
          ? {
              label: "Undo",
              onClick: async () => {
                const { _id: _discardedId, ...restore } = target;
                void _discardedId;
                const { addExpense } =
                  await import("@/services/expenseService");
                await addExpense(restore);
                await client.invalidateQueries({ queryKey: ["expenses"] });
              },
            }
          : undefined,
      });
    } catch {
      toast.error("Unable to delete transaction");
    }
  };
  const exportCsv = async () => {
    try {
      const response = await API.get("/expenses/export", {
        params: query,
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "transactions.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Unable to export transactions");
    }
  };
  const deleteSelected = async () => {
    if (!selected.length) return;
    try {
      await API.post("/expenses/bulk-delete", { ids: selected });
      setSelected([]);
      setBulkDeleteOpen(false);
      await client.invalidateQueries({ queryKey: ["expenses"] });
      toast.success("Selected transactions deleted");
    } catch {
      toast.error("Unable to delete selected transactions");
    }
  };
  const duplicate = async (transaction: Transaction) => {
    const { _id, ...copy } = transaction;
    void _id;
    try {
      await addExpense(copy);
      await client.invalidateQueries({ queryKey: ["expenses"] });
      toast.success("Transaction duplicated");
    } catch {
      toast.error("Unable to duplicate transaction");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Transactions</h1>
          <p className="text-muted-foreground text-sm">
            Search, filter, and manage your income and expenses.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv}>
            Export CSV
          </Button>
          <Button asChild>
            <Link to="/transactions?new=1">
              <Plus />
              Add transaction
            </Link>
          </Button>
        </div>
      </header>
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Income", summary.data?.totalIncome],
          ["Expenses", summary.data?.totalExpense],
          ["Balance", summary.data?.balance],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm">
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-semibold tabular-nums">
              {formatCurrency(Number(value) || 0)}
            </CardContent>
          </Card>
        ))}
      </section>
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <div className="relative min-w-48 flex-1">
            <Search className="text-muted-foreground absolute left-3 top-2.5 size-4" />
            <Input
              aria-label="Search transactions"
              className="pl-9"
              placeholder="Search title or description"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
            />
          </div>
          <Tabs value={type} onValueChange={(value) => change("type", value)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="income">Income</TabsTrigger>
              <TabsTrigger value="expense">Expense</TabsTrigger>
            </TabsList>
          </Tabs>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" aria-label="Filter categories">
                {selectedCategories.length
                  ? `Categories (${selectedCategories.length})`
                  : "All categories"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-0" align="start">
              <Command>
                <CommandInput placeholder="Find category..." />
                <CommandList>
                  <CommandEmpty>No category found.</CommandEmpty>
                  {categories.map(({ name }) => (
                    <CommandItem
                      key={name}
                      value={name}
                      onSelect={() => toggleCategory(name)}
                    >
                      <Checkbox
                        checked={selectedCategories.includes(name)}
                        aria-label={`Filter ${name}`}
                      />
                      {name}
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <Select
            value={paymentMethod}
            onValueChange={(value) => change("paymentMethod", value)}
          >
            <SelectTrigger aria-label="Filter payment method">
              <SelectValue placeholder="Payment method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All methods</SelectItem>
              {paymentMethods.map((method) => (
                <SelectItem key={method} value={method}>
                  {method.replaceAll("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                {from || to
                  ? `${from ? format(parseISO(from), "PP") : "Start"} – ${to ? format(parseISO(to), "PP") : "End"}`
                  : "Any date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-0">
              <div className="flex flex-wrap gap-1 p-2">
                {[
                  ["This month", startOfMonth(new Date()), new Date()],
                  [
                    "Last month",
                    startOfMonth(subMonths(new Date(), 1)),
                    subDays(startOfMonth(new Date()), 1),
                  ],
                  ["Last 30 days", subDays(new Date(), 29), new Date()],
                  ["This year", startOfYear(new Date()), new Date()],
                ].map(([label, start, end]) => (
                  <Button
                    key={String(label)}
                    size="sm"
                    variant="outline"
                    onClick={() => changeRange(start as Date, end as Date)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <Calendar
                mode="range"
                selected={{
                  from: from ? parseISO(from) : undefined,
                  to: to ? parseISO(to) : undefined,
                }}
                onSelect={(range) => changeRange(range?.from, range?.to)}
              />
              {(from || to) && (
                <div className="p-2 pt-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => changeRange()}
                  >
                    Clear date range
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
          <Button
            variant="ghost"
            onClick={() => {
              setSearchDraft("");
              setParams(new URLSearchParams(), { replace: true });
            }}
          >
            <RefreshCw />
            Clear
          </Button>
        </CardContent>
      </Card>
      {selected.length > 0 && (
        <div className="bg-card flex items-center justify-between rounded-lg border p-3">
          <span>{selected.length} selected</span>
          <Button variant="destructive" onClick={() => setBulkDeleteOpen(true)}>
            <Trash2 />
            Delete selected
          </Button>
        </div>
      )}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>
            All transactions{" "}
            <span className="text-muted-foreground text-sm font-normal">
              ({pagination?.total ?? 0})
            </span>
          </CardTitle>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => change("limit", value)}
          >
            <SelectTrigger aria-label="Transactions per page" className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 25, 50].map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size} per page
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {list.isPending ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : list.error ? (
            <div role="alert" className="space-y-3 text-sm">
              <p>{list.error.message}</p>
              <Button variant="outline" onClick={() => void list.refetch()}>
                Retry
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="grid justify-items-center gap-2 py-12 text-center">
              <Wallet className="text-muted-foreground size-10" />
              <h2 className="font-semibold">No transactions found</h2>
              <p className="text-muted-foreground text-sm">
                Adjust filters or add a transaction.
              </p>
              <Button asChild>
                <Link to="/transactions?new=1">
                  <Plus />
                  Add transaction
                </Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Checkbox
                      aria-label="Select page"
                      checked={
                        rows.length > 0 &&
                        rows.every((row) => selected.includes(row._id))
                      }
                      onCheckedChange={(checked) =>
                        setSelected(checked ? rows.map((row) => row._id) : [])
                      }
                    />
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      aria-label={`Sort by date ${sort === "-date" ? "ascending" : "descending"}`}
                      onClick={() =>
                        change("sort", sort === "-date" ? "date" : "-date")
                      }
                    >
                      Date {sort === "-date" ? "↓" : sort === "date" ? "↑" : ""}
                    </Button>
                  </TableHead>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">
                    <Button
                      variant="ghost"
                      aria-label={`Sort by amount ${sort === "-amount" ? "ascending" : "descending"}`}
                      onClick={() =>
                        change(
                          "sort",
                          sort === "-amount" ? "amount" : "-amount",
                        )
                      }
                    >
                      Amount{" "}
                      {sort === "-amount" ? "↓" : sort === "amount" ? "↑" : ""}
                    </Button>
                  </TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map(({ original: row }) => (
                  <TableRow key={row._id}>
                    <TableCell>
                      <Checkbox
                        aria-label={`Select ${row.title}`}
                        checked={selected.includes(row._id)}
                        onCheckedChange={(checked) =>
                          setSelected((current) =>
                            checked
                              ? [...current, row._id]
                              : current.filter((id) => id !== row._id),
                          )
                        }
                      />
                    </TableCell>
                    <TableCell>{formatDate(row.date)}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        {row.type === "income" ? (
                          <ArrowUpRight
                            aria-label="Income"
                            className="size-4 text-emerald-600"
                          />
                        ) : (
                          <ArrowDownRight
                            aria-label="Expense"
                            className="text-destructive size-4"
                          />
                        )}
                        <span>
                          <strong>{row.title}</strong>
                          <span className="text-muted-foreground block max-w-48 truncate text-xs">
                            {row.description}
                          </span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{row.category}</Badge>
                    </TableCell>
                    <TableCell>
                      {row.paymentMethod.replaceAll("_", " ")}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium tabular-nums ${row.type === "income" ? "text-emerald-600" : "text-destructive"}`}
                    >
                      {row.type === "income" ? "+" : "−"}
                      {formatCurrency(row.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Duplicate ${row.title}`}
                          onClick={() => void duplicate(row)}
                        >
                          <Copy />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${row.title}`}
                          onClick={() => setEdit(row)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${row.title}`}
                          onClick={() => setDeleteTarget(row._id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {pagination && pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => change("page", String(page - 1))}
              >
                Previous
              </Button>
              <span className="text-sm">
                Page {page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= pagination.totalPages}
                onClick={() => change("page", String(page + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      {isMobile ? (
        <Sheet open={dialog} onOpenChange={(open) => !open && closeForm()}>
          <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>
                {edit ? "Edit transaction" : "Add transaction"}
              </SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-4">{transactionForm}</div>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={dialog} onOpenChange={(open) => !open && closeForm()}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {edit ? "Edit transaction" : "Add transaction"}
              </DialogTitle>
            </DialogHeader>
            {transactionForm}
          </DialogContent>
        </Dialog>
      )}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              You can undo this from the confirmation toast.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selected.length} selected transactions?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void deleteSelected()}>
              Delete selected
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
