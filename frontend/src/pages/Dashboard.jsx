import { useEffect, useState } from "react";
import { useNavigate, Link, NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  UserRound,
  LogOut,
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowRight,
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
} from "recharts";

import { getExpenses } from "../services/expenseService";
import { useAuth } from "../context/AuthContext";

import "./Dashboard.css";

// Format amount into Indian currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

function Dashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch transactions from backend
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getExpenses();

        setTransactions(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Dashboard error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load transactions. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  // Calculate total income
  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  // Calculate total expenses
  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  // Calculate available balance
  const totalBalance = totalIncome - totalExpenses;

  // Prepare monthly chart data
  const monthlyData = [];

  for (let i = 5; i >= 0; i--) {
    const currentDate = new Date();

    currentDate.setDate(1);
    currentDate.setMonth(currentDate.getMonth() - i);

    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();

    const monthTransactions = transactions.filter((item) => {
      const transactionDate = new Date(item.date);

      return (
        transactionDate.getMonth() === month &&
        transactionDate.getFullYear() === year
      );
    });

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
      month: currentDate.toLocaleString("en-IN", {
        month: "short",
      }),
      income,
      expense,
    });
  }

  // Prepare expense category chart data
  const categoryTotals = {};

  transactions
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      const category = item.category || "Other";

      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        Number(item.amount || 0);
    });

  const categoryData = Object.entries(categoryTotals).map(
    ([name, value]) => ({
      name,
      value,
    })
  );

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

  // Get latest five transactions
  const recentTransactions = [...transactions]
    .sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    )
    .slice(0, 5);

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-container">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="sidebar-logo">
          <Wallet size={28} />
          <h2>ExpenseFlow</h2>
        </div>

        <p className="menu-heading">MENU</p>

        <nav className="sidebar-menu">

          {/* Dashboard */}
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={20} />
            Dashboard
          </NavLink>

          {/* Transactions */}
          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <ArrowLeftRight size={20} />
            Transactions
          </NavLink>

          {/* Analytics */}
          <NavLink
            to="/analytics"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <ChartNoAxesCombined size={20} />
            Analytics
          </NavLink>

          {/* Profile */}
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <UserRound size={20} />
            Profile
          </NavLink>

        </nav>

        {/* Logout */}
        <button
          className="logout-button"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* HEADER */}
        <header className="dashboard-header">

          <div>
            <h1>Dashboard</h1>
            <p>
              Welcome back! Here's your financial overview.
            </p>
          </div>

          <button
            className="add-transaction-button"
            onClick={() => navigate("/add-transaction")}
          >
            <Plus size={19} />
            Add Transaction
          </button>

        </header>

        {/* LOADING */}
        {loading ? (

          <div className="dashboard-message">
            Loading your financial data...
          </div>

        ) : error ? (

          <div className="dashboard-error">
            {error}
          </div>

        ) : (

          <>

            {/* SUMMARY CARDS */}
            <section className="summary-grid">

              {/* BALANCE */}
              <div className="summary-card">

                <div className="card-icon balance-icon">
                  <Wallet size={23} />
                </div>

                <p>Total Balance</p>

                <h2>{formatCurrency(totalBalance)}</h2>

                <span>Your available balance</span>

              </div>

              {/* INCOME */}
              <div className="summary-card">

                <div className="card-icon income-icon">
                  <TrendingUp size={23} />
                </div>

                <p>Total Income</p>

                <h2>{formatCurrency(totalIncome)}</h2>

                <span>Your total earnings</span>

              </div>

              {/* EXPENSE */}
              <div className="summary-card">

                <div className="card-icon expense-icon">
                  <TrendingDown size={23} />
                </div>

                <p>Total Expenses</p>

                <h2>{formatCurrency(totalExpenses)}</h2>

                <span>Your total spending</span>

              </div>

            </section>

            {/* CHARTS */}
            <section className="dashboard-content-grid">

              {/* FINANCIAL OVERVIEW */}
              <div className="dashboard-panel">

                <h3>Financial Overview</h3>

                <p className="panel-subtitle">
                  Monthly income and expenses
                </p>

                {transactions.length === 0 ? (

                  <div className="empty-chart">
                    <ChartNoAxesCombined size={45} />

                    <p>No financial data available yet.</p>

                    <span>
                      Add transactions to view your financial overview.
                    </span>
                  </div>

                ) : (

                  <div className="chart-container">

                    <ResponsiveContainer width="100%" height={280}>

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
                          name="Expense"
                          fill="#ed684f"
                          radius={[5, 5, 0, 0]}
                        />

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                )}

              </div>

              {/* EXPENSE CATEGORIES */}
              <div className="dashboard-panel">

                <h3>Expense Categories</h3>

                <p className="panel-subtitle">
                  Spending by category
                </p>

                {categoryData.length === 0 ? (

                  <div className="empty-chart">
                    <ChartNoAxesCombined size={45} />

                    <p>No expense data available.</p>

                    <span>
                      Your category breakdown will appear here.
                    </span>
                  </div>

                ) : (

                  <div className="chart-container">

                    <ResponsiveContainer width="100%" height={280}>

                      <PieChart>

                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          outerRadius={90}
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

            {/* RECENT TRANSACTIONS */}
            <section className="dashboard-panel recent-panel">

              <div className="recent-header">

                <div>
                  <h3>Recent Transactions</h3>

                  <p className="panel-subtitle">
                    Your latest financial activities
                  </p>
                </div>

                <Link
                  to="/transactions"
                  className="view-all-link"
                >
                  View All
                  <ArrowRight size={16} />
                </Link>

              </div>

              {recentTransactions.length === 0 ? (

                <div className="empty-transactions">

                  <Wallet size={40} />

                  <p>No transactions yet</p>

                  <span>
                    Your transactions will appear here.
                  </span>

                </div>

              ) : (

                <div className="transaction-list">

                  {recentTransactions.map((transaction) => (

                    <div
                      className="transaction-item"
                      key={transaction._id}
                    >

                      <div className="transaction-info">

                        <div
                          className={`transaction-icon ${
                            transaction.type === "income"
                              ? "income-icon"
                              : "expense-icon"
                          }`}
                        >

                          {transaction.type === "income" ? (
                            <TrendingUp size={20} />
                          ) : (
                            <TrendingDown size={20} />
                          )}

                        </div>

                        <div>

                          <h4>{transaction.title}</h4>

                          <span>
                            {transaction.category} •{" "}
                            {new Date(
                              transaction.date
                            ).toLocaleDateString("en-IN")}
                          </span>

                        </div>

                      </div>

                      <strong
                        className={
                          transaction.type === "income"
                            ? "income-amount"
                            : "expense-amount"
                        }
                      >

                        {transaction.type === "income" ? "+" : "-"}

                        {formatCurrency(
                          Number(transaction.amount)
                        )}

                      </strong>

                    </div>

                  ))}

                </div>

              )}

            </section>

          </>

        )}

      </main>

    </div>
  );
}

export default Dashboard;