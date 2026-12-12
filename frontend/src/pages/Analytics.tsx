import { useQuery } from "@tanstack/react-query";
import { Download, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { categories } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import API from "@/services/api";
import { getExpenseSummary } from "@/services/expenseService";

export default function Analytics() {
  usePageTitle("Analytics");
  const [period, setPeriod] = useState("6");
  const from = useMemo(() => {
    if (period === "all") return undefined;
    const now = new Date();
    return new Date(
      now.getFullYear(),
      now.getMonth() - Number(period) + 1,
      1,
    ).toISOString();
  }, [period]);
  const query = useQuery({
    queryKey: ["expense-summary", from],
    queryFn: () =>
      getExpenseSummary({
        ...(from && { from }),
        to: new Date().toISOString(),
      }),
  });
  const summary = query.data;
  const months = useMemo(
    () =>
      (summary?.byMonth || []).reduce<
        { month: string; income: number; expense: number }[]
      >((rows, item) => {
        const label = new Date(item.year, item.month - 1, 1).toLocaleDateString(
          "en-IN",
          { month: "short", year: "2-digit" },
        );
        const row = rows.find((entry) => entry.month === label) || {
          month: label,
          income: 0,
          expense: 0,
        };
        row[item.type as "income" | "expense"] = item.total;
        if (!rows.includes(row)) rows.push(row);
        return rows;
      }, []),
    [summary],
  );
  const categoriesData = (summary?.byCategory || []).sort(
    (a, b) => b.total - a.total,
  );
  const topCategory = categoriesData[0];
  const topPaymentMethod = summary?.byPaymentMethod?.[0];
  const exportCsv = async () => {
    try {
      const response = await API.get("/expenses/export", {
        params: { ...(from && { from }), to: new Date().toISOString() },
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "analytics.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Unable to download analytics");
    }
  };
  const stats = [
    { label: "Income", amount: summary?.totalIncome || 0, Icon: TrendingUp },
    {
      label: "Expenses",
      amount: summary?.totalExpense || 0,
      Icon: TrendingDown,
    },
    { label: "Balance", amount: summary?.balance || 0, Icon: Wallet },
  ];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Financial analytics</h1>
          <p className="text-muted-foreground text-sm">
            Income, spending, and category patterns.
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger aria-label="Analytics period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">This month</SelectItem>
              <SelectItem value="3">Last 3 months</SelectItem>
              <SelectItem value="6">Last 6 months</SelectItem>
              <SelectItem value="12">This year</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => void exportCsv()}>
            <Download />
            Export CSV
          </Button>
        </div>
      </header>
      {query.isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((key) => (
            <Skeleton key={key} className="h-64" />
          ))}
        </div>
      ) : query.error ? (
        <Card>
          <CardContent className="text-destructive py-8">
            Unable to load analytics.
          </CardContent>
        </Card>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            {stats.map(({ label, amount, Icon }) => (
              <Card key={label}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Icon className="size-4" />
                    {label}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xl font-semibold">
                  {formatCurrency(amount)}
                </CardContent>
              </Card>
            ))}
          </section>
          <section className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Monthly income and expenses</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={months}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="var(--chart-2)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="expense"
                      name="Expenses"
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
                      outerRadius={90}
                      label
                    >
                      {categoriesData.map((item, index) => (
                        <Cell
                          key={item.category}
                          fill={
                            categories.find(
                              (entry) => entry.name === item.category,
                            )?.color || `var(--chart-${(index % 5) + 1})`
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </section>
          <section className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Daily spending trend</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary?.dailySpend || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value) =>
                        new Date(value).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })
                      }
                    />
                    <YAxis />
                    <Tooltip
                      labelFormatter={(value) => formatDate(String(value))}
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Spending"
                      stroke="var(--chart-1)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Payment methods</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary?.byPaymentMethod || []}
                      dataKey="total"
                      nameKey="paymentMethod"
                      outerRadius={85}
                      label
                    >
                      {(summary?.byPaymentMethod || []).map((item, index) => (
                        <Cell
                          key={item.paymentMethod}
                          fill={`var(--chart-${(index % 5) + 1})`}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </section>
          <Card>
            <CardHeader>
              <CardTitle>Top 5 expenses</CardTitle>
            </CardHeader>
            <CardContent>
              {(summary?.topExpenses || []).length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Expense</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary?.topExpenses.map((item) => (
                      <TableRow key={item._id}>
                        <TableCell className="font-medium">
                          {item.title}
                        </TableCell>
                        <TableCell>{item.category}</TableCell>
                        <TableCell>{formatDate(item.date)}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(item.amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-sm">
                  No expenses in this period.
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Insights</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {topCategory ? (
                <p>
                  You spent {formatCurrency(topCategory.total)} on{" "}
                  {topCategory.category}, your highest spending category for
                  this period.
                </p>
              ) : (
                <p>No category spending recorded for this period.</p>
              )}
              {topPaymentMethod && (
                <p>
                  {topPaymentMethod.paymentMethod.replaceAll("_", " ")} was your
                  most used payment method by spending.
                </p>
              )}
              {(summary?.dailySpend || []).length > 0 && (
                <p>
                  Your average daily spend was{" "}
                  {formatCurrency(
                    summary!.dailySpend.reduce(
                      (total, item) => total + item.total,
                      0,
                    ) / summary!.dailySpend.length,
                  )}{" "}
                  across days with expenses.
                </p>
              )}
            </CardContent>
          </Card>
          <p className="sr-only">
            Income was {formatCurrency(summary?.totalIncome || 0)} and expenses
            were {formatCurrency(summary?.totalExpense || 0)} for the selected
            period. Daily spending is shown as a trend line. Payment methods are
            compared by expense total. The top expenses table lists up to five
            expenses ordered by amount.{" "}
            {topCategory
              ? `${topCategory.category} was the highest spending category.`
              : "There was no category spending."}
          </p>
        </>
      )}
    </div>
  );
}
