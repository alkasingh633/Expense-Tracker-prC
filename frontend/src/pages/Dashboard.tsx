import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { Link, useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { categories } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import API from "@/services/api";
import { getExpensePage, getExpenseSummary } from "@/services/expenseService";

type BudgetStatus = {
  category: string;
  limit: number;
  spent: number;
  percentage: number;
};

export default function Dashboard() {
  usePageTitle("Dashboard");
  const navigate = useNavigate();
  const [period, setPeriod] = useState("month");
  const now = new Date();
  const from = useMemo(() => {
    const date = new Date();
    if (period === "month") date.setDate(1);
    if (period === "three") date.setMonth(date.getMonth() - 2, 1);
    if (period === "six") date.setMonth(date.getMonth() - 5, 1);
    if (period === "year") date.setMonth(0, 1);
    return date.toISOString();
  }, [period]);
  const periodMonths =
    period === "month" ? 1 : period === "three" ? 3 : period === "six" ? 6 : 12;
  const previousTo = new Date(new Date(from).getTime() - 1).toISOString();
  const previousFromDate = new Date(from);
  previousFromDate.setMonth(previousFromDate.getMonth() - periodMonths);
  const previousFrom = previousFromDate.toISOString();
  const summaryQuery = useQuery({
    queryKey: ["expense-summary", from],
    queryFn: () => getExpenseSummary({ from, to: now.toISOString() }),
  });
  const previousSummaryQuery = useQuery({
    queryKey: ["expense-summary", "previous", previousFrom, previousTo],
    queryFn: () => getExpenseSummary({ from: previousFrom, to: previousTo }),
  });
  const recentQuery = useQuery({
    queryKey: ["expenses", "recent"],
    queryFn: () => getExpensePage({ page: 1, limit: 5 }),
  });
  const budgetQuery = useQuery({
    queryKey: ["budget-status", now.toISOString().slice(0, 7)],
    queryFn: async () =>
      (
        await API.get<BudgetStatus[]>("/budgets/status", {
          params: { month: now.toISOString().slice(0, 7) },
        })
      ).data,
  });
  const summary = summaryQuery.data;
  const recent = recentQuery.data?.data || [];
  const monthly = useMemo(
    () =>
      (summary?.byMonth || []).reduce<
        { month: string; income: number; expense: number }[]
      >((rows, row) => {
        const label = new Date(row.year, row.month - 1, 1).toLocaleDateString(
          "en-IN",
          { month: "short" },
        );
        const entry = rows.find((item) => item.month === label) || {
          month: label,
          income: 0,
          expense: 0,
        };
        entry[row.type as "income" | "expense"] = row.total;
        if (!rows.includes(entry)) rows.push(entry);
        return rows;
      }, []),
    [summary],
  );
  const categoriesData = (summary?.byCategory || []).sort(
    (a, b) => b.total - a.total,
  );
  const income = summary?.totalIncome || 0;
  const expense = summary?.totalExpense || 0;
  const balance = summary?.balance || 0;
  const previousSummary = previousSummaryQuery.data;
  const zero = !income && !expense && recentQuery.data?.pagination.total === 0;
  if (summaryQuery.isPending || recentQuery.isPending)
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="col-span-full h-80" />
      </div>
    );
  if (summaryQuery.error || recentQuery.error)
    return (
      <Card>
        <CardContent className="grid justify-items-start gap-3 py-8">
          <p role="alert">Unable to load dashboard data.</p>
          <Button
            variant="outline"
            onClick={() => {
              void summaryQuery.refetch();
              void recentQuery.refetch();
            }}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  if (zero)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Welcome to Expense Tracker</CardTitle>
          <p className="text-muted-foreground text-sm">
            Set up your financial overview in three steps.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <p>1. Add your income</p>
          <p>2. Track your spending</p>
          <p>3. Set category budgets</p>
          <Button
            className="sm:col-span-3"
            onClick={() => navigate("/transactions?new=1")}
          >
            <Plus />
            Add your first transaction
          </Button>
        </CardContent>
      </Card>
    );
  const stats = [
    {
      label: "Balance",
      value: balance,
      previous: previousSummary?.balance,
      Icon: Wallet,
    },
    {
      label: "Income",
      value: income,
      previous: previousSummary?.totalIncome,
      Icon: TrendingUp,
    },
    {
      label: "Expenses",
      value: expense,
      previous: previousSummary?.totalExpense,
      Icon: TrendingDown,
    },
    {
      label: "Savings rate",
      value: income ? `${Math.round((balance / income) * 100)}%` : "0%",
      previous: previousSummary?.totalIncome
        ? (previousSummary.balance / previousSummary.totalIncome) * 100
        : 0,
      current: income ? (balance / income) * 100 : 0,
      Icon: ArrowUpRight,
    },
  ];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Your financial overview.
          </p>
        </div>
        <Button onClick={() => navigate("/transactions?new=1")}>
          <Plus />
          Add transaction
        </Button>
      </header>
      <Tabs value={period} onValueChange={setPeriod}>
        <TabsList>
          <TabsTrigger value="month">This month</TabsTrigger>
          <TabsTrigger value="three">3 months</TabsTrigger>
          <TabsTrigger value="six">6 months</TabsTrigger>
          <TabsTrigger value="year">This year</TabsTrigger>
        </TabsList>
      </Tabs>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, previous, current, Icon }) => {
          const currentValue =
            current ?? (typeof value === "number" ? value : 0);
          const delta =
            previous === undefined || previous === 0
              ? currentValue > 0
                ? 100
                : 0
              : ((currentValue - previous) / Math.abs(previous)) * 100;
          const improving = label === "Expenses" ? delta <= 0 : delta >= 0;
          return (
            <Card key={label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm">{label}</CardTitle>
                <Icon className="text-muted-foreground size-4" />
              </CardHeader>
              <CardContent className="text-xl font-semibold tabular-nums">
                {typeof value === "number" ? formatCurrency(value) : value}
                {previous !== undefined && (
                  <Badge
                    variant="secondary"
                    className="ml-2 align-middle text-xs"
                  >
                    {delta >= 0 ? (
                      <TrendingUp className="size-3" />
                    ) : (
                      <TrendingDown className="size-3" />
                    )}
                    <span
                      className={
                        improving
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-destructive"
                      }
                    >
                      {Math.round(Math.abs(delta))}% vs previous
                    </span>
                  </Badge>
                )}
              </CardContent>
            </Card>
          );
        })}
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cash flow</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Legend />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="var(--chart-2)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expense"
                  name="Expense"
                  fill="var(--chart-5)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Spending by category</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoriesData}
                  dataKey="total"
                  nameKey="category"
                  outerRadius={85}
                  label
                >
                  {categoriesData.map((entry, index) => (
                    <Cell
                      key={entry.category}
                      fill={
                        categories.find((item) => item.name === entry.category)
                          ?.color || `var(--chart-${(index % 5) + 1})`
                      }
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent transactions</CardTitle>
          <Button variant="ghost" asChild>
            <Link to="/transactions">
              View all
              <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="divide-y">
          {recent.map((item) => (
            <div
              key={item._id}
              className="flex items-center justify-between gap-2 py-3"
            >
              <div className="flex items-center gap-2">
                {item.type === "income" ? (
                  <ArrowUpRight className="size-4 text-emerald-600" />
                ) : (
                  <ArrowDownRight className="text-destructive size-4" />
                )}
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-muted-foreground text-xs">
                    {item.category} · {formatDate(item.date)}
                  </p>
                </div>
              </div>
              <strong className="tabular-nums">
                {item.type === "income" ? "+" : "−"}
                {formatCurrency(item.amount)}
              </strong>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Budget overview</CardTitle>
          <Button variant="ghost" asChild>
            <Link to="/budgets">Manage budgets</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {budgetQuery.data?.length ? (
            [...budgetQuery.data]
              .sort((a, b) => b.percentage - a.percentage)
              .slice(0, 3)
              .map((budget) => (
                <div key={budget.category} className="space-y-1.5">
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{budget.category}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {formatCurrency(budget.spent)} /{" "}
                      {formatCurrency(budget.limit)}
                    </span>
                  </div>
                  <Progress
                    value={Math.min(100, budget.percentage)}
                    aria-label={`${budget.category} budget ${Math.round(budget.percentage)}% used`}
                  />
                </div>
              ))
          ) : (
            <p className="text-muted-foreground text-sm">
              Set a budget to track your category spending.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
