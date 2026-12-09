import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Wallet,
  LayoutDashboard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  UserRound,
  LogOut,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from "recharts";

import { getExpenses } from "../services/expenseService";

import "./Analytics.css";

// Currency formatter
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const COLORS = [
  "#6d5dfc",
  "#16a36a",
  "#ed684f",
  "#f5a623",
  "#3498db",
  "#e056a0",
  "#8e44ad",
  "#20b2aa",
  "#d35400",
  "#7f8c8d",
];

function Analytics() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("6");

  // Fetch transactions
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getExpenses();

      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Analytics error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load analytics data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Filter transactions according to selected period
  const filteredTransactions = useMemo(() => {
    if (period === "all") {
      return transactions;
    }

    const months = Number(period);
    const startDate = new Date();

    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    startDate.setMonth(startDate.getMonth() - (months - 1));

    return transactions.filter((item) => {
      return new Date(item.date) >= startDate;
    });
  }, [transactions, period]);

  // Calculate income
  const totalIncome = filteredTransactions
    .filter((item) => item.type === "income")
    .reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

  // Calculate expenses
  const totalExpenses = filteredTransactions
    .filter((item) => item.type === "expense")
    .reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

  // Calculate balance
  const balance = totalIncome - totalExpenses;

  // Calculate savings rate
  const savingsRate =
    totalIncome > 0
      ? ((balance / totalIncome) * 100).toFixed(1)
      : 0;

  // Calculate monthly average expenses
  const monthlyAverage =
    period === "all"
      ? totalExpenses /
        Math.max(
          1,
          new Set(
            filteredTransactions.map((item) => {
              const date = new Date(item.date);
              return `${date.getFullYear()}-${date.getMonth()}`;
            })
          ).size
        )
      : totalExpenses / Number(period);

  // Calculate category-wise expenses
  const categoryTotals = {};

  filteredTransactions
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      const category = item.category || "Other";

      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        Number(item.amount || 0);
    });

  const categoryData = Object.entries(categoryTotals)
    .map(([name, value]) => ({
      name,
      value,
    }))
    .sort((a, b) => b.value - a.value);

  // Highest spending category
  const highestCategory =
    categoryData.length > 0
      ? categoryData[0].name
      : "No data";

  // Monthly chart data
  const monthlyData = [];

  const numberOfMonths =
    period === "all"
      ? 12
      : Number(period);

  for (let i = numberOfMonths - 1; i >= 0; i--) {
    const date = new Date();

    date.setDate(1);
    date.setMonth(date.getMonth() - i);

    const month = date.getMonth();
    const year = date.getFullYear();

    const monthTransactions = filteredTransactions.filter(
      (item) => {
        const transactionDate = new Date(item.date);

        return (
          transactionDate.getMonth() === month &&
          transactionDate.getFullYear() === year
        );
      }
    );

    const income = monthTransactions
      .filter((item) => item.type === "income")
      .reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      );

    const expense = monthTransactions
      .filter((item) => item.type === "expense")
      .reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      );

    monthlyData.push({
      month: date.toLocaleString("en-IN", {
        month: "short",
        year: "2-digit",
      }),
      income,
      expense,
      savings: income - expense,
    });
  }

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  return (
    <div className="analytics-container">

      {/* SIDEBAR */}
      <aside className="analytics-sidebar">

        <div className="analytics-logo">
          <Wallet size={28} />
          <h2>ExpenseFlow</h2>
        </div>

        <p className="analytics-menu-heading">MENU</p>

        <nav className="analytics-menu">

          <Link to="/dashboard">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>

          <Link to="/transactions">
            <ArrowLeftRight size={20} />
            Transactions
          </Link>

          <Link to="/analytics" className="analytics-active">
            <ChartNoAxesCombined size={20} />
            Analytics
          </Link>

          <Link to="/dashboard">
            <UserRound size={20} />
            Profile
          </Link>

        </nav>

        <button
          className="analytics-logout"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="analytics-main">

        {/* HEADER */}
        <header className="analytics-header">

          <div>
            <h1>Financial Analytics</h1>

            <p>
              Understand your financial performance and spending habits.
            </p>
          </div>

          <div className="analytics-filter">

            <CalendarDays size={19} />

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="6">Last 6 Months</option>
              <option value="12">Last 12 Months</option>
              <option value="all">All Time</option>
            </select>

            <button
              onClick={fetchTransactions}
              title="Refresh analytics"
            >
              <RefreshCw size={18} />
            </button>

          </div>

        </header>

        {/* LOADING */}
        {loading ? (

          <div className="analytics-message">
            Loading your financial analytics...
          </div>

        ) : error ? (

          <div className="analytics-error">
            {error}
          </div>

        ) : (

          <>

            {/* SUMMARY CARDS */}
            <section className="analytics-stats">

              <div className="analytics-card">

                <div className="analytics-card-icon income-bg">
                  <TrendingUp size={23} />
                </div>

                <p>Total Income</p>

                <h2>{formatCurrency(totalIncome)}</h2>

                <span>Your total earnings</span>

              </div>

              <div className="analytics-card">

                <div className="analytics-card-icon expense-bg">
                  <TrendingDown size={23} />
                </div>

                <p>Total Expenses</p>

                <h2>{formatCurrency(totalExpenses)}</h2>

                <span>Your total spending</span>

              </div>

              <div className="analytics-card">

                <div className="analytics-card-icon balance-bg">
                  <Wallet size={23} />
                </div>

                <p>Net Balance</p>

                <h2>{formatCurrency(balance)}</h2>

                <span>Income minus expenses</span>

              </div>

              <div className="analytics-card">

                <div className="analytics-card-icon savings-bg">
                  <PiggyBank size={23} />
                </div>

                <p>Savings Rate</p>

                <h2>{savingsRate}%</h2>

                <span>Net balance / income</span>

              </div>

            </section>

            {/* ADDITIONAL INSIGHTS */}
            <section className="analytics-insights">

              <div className="insight-card">

                <h3>Average Monthly Expenses</h3>

                <h2>{formatCurrency(monthlyAverage)}</h2>

                <p>Average spending per month</p>

              </div>

              <div className="insight-card">

                <h3>Highest Spending Category</h3>

                <h2>{highestCategory}</h2>

                <p>Your highest expense category</p>

              </div>

              <div className="insight-card">

                <h3>Total Transactions</h3>

                <h2>{filteredTransactions.length}</h2>

                <p>Income and expense records</p>

              </div>

            </section>

            {/* CHARTS */}
            <section className="analytics-charts">

              {/* INCOME VS EXPENSE */}
              <div className="analytics-panel">

                <h3>Income vs Expenses</h3>

                <p>Monthly financial comparison</p>

                <div className="analytics-chart">

                  <ResponsiveContainer width="100%" height={300}>

                    <BarChart data={monthlyData}>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                      />

                      <XAxis dataKey="month" />

                      <YAxis />

                      <Tooltip
                        formatter={(value) =>
                          formatCurrency(value)
                        }
                      />

                      <Legend />

                      <Bar
                        dataKey="income"
                        name="Income"
                        fill="#16a36a"
                        radius={[5, 5, 0, 0]}
                      />

                      <Bar
                        dataKey="expense"
                        name="Expenses"
                        fill="#ed684f"
                        radius={[5, 5, 0, 0]}
                      />

                    </BarChart>

                  </ResponsiveContainer>

                </div>

              </div>

              {/* CATEGORY BREAKDOWN */}
              <div className="analytics-panel">

                <h3>Expense Breakdown</h3>

                <p>Category-wise spending distribution</p>

                {categoryData.length === 0 ? (

                  <div className="analytics-empty">
                    No expense data available.
                  </div>

                ) : (

                  <div className="analytics-chart">

                    <ResponsiveContainer width="100%" height={300}>

                      <PieChart>

                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          outerRadius={100}
                          label
                        >

                          {categoryData.map((entry, index) => (

                            <Cell
                              key={entry.name}
                              fill={COLORS[index % COLORS.length]}
                            />

                          ))}

                        </Pie>

                        <Tooltip
                          formatter={(value) =>
                            formatCurrency(value)
                          }
                        />

                        <Legend />

                      </PieChart>

                    </ResponsiveContainer>

                  </div>

                )}

              </div>

            </section>

            {/* MONTHLY SPENDING TREND */}
            <section className="analytics-panel trend-panel">

              <h3>Monthly Savings Trend</h3>

              <p>Comparison of income and expenses over time</p>

              <div className="analytics-chart">

                <ResponsiveContainer width="100%" height={300}>

                  <LineChart data={monthlyData}>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis dataKey="month" />

                    <YAxis />

                    <Tooltip
                      formatter={(value) =>
                        formatCurrency(value)
                      }
                    />

                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="savings"
                      name="Net Savings"
                      stroke="#6d5dfc"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            </section>

          </>

        )}

      </main>

    </div>
  );
}

export default Analytics;