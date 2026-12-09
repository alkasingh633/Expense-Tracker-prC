import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  TrendingUp,
  TrendingDown,
  X,
  Filter,
  RefreshCw,
} from "lucide-react";

import {
  getExpenses,
  updateExpense,
  deleteExpense,
} from "../services/expenseService";

import { Link } from "react-router-dom";
import "./Transactions.css";

const categories = [
  "Food",
  "Shopping",
  "Travel",
  "Bills",
  "Entertainment",
  "Health",
  "Education",
  "Groceries",
  "Rent",
  "Other",
];

const initialForm = {
  title: "",
  amount: "",
  category: "Food",
  type: "expense",
  date: new Date().toISOString().split("T")[0],
  description: "",
  paymentMethod: "cash",
};

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Edit modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  // Fetch transactions
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getExpenses();

      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load transactions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Calculate summary
  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  const balance = totalIncome - totalExpenses;

  // Search and filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((item) => {
        const matchesSearch =
          item.title?.toLowerCase().includes(search.toLowerCase()) ||
          item.description?.toLowerCase().includes(search.toLowerCase());

        const matchesType =
          typeFilter === "all" || item.type === typeFilter;

        const matchesCategory =
          categoryFilter === "all" ||
          item.category === categoryFilter;

        const matchesDate =
          !dateFilter ||
          new Date(item.date).toLocaleDateString("en-CA") === dateFilter;

        return (
          matchesSearch &&
          matchesType &&
          matchesCategory &&
          matchesDate
        );
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, search, typeFilter, categoryFilter, dateFilter]);

  // Open edit modal
  const handleEdit = (transaction) => {
    setSelectedId(transaction._id);

    setFormData({
      title: transaction.title || "",
      amount: transaction.amount || "",
      category: transaction.category || "Other",
      type: transaction.type || "expense",
      date: transaction.date
        ? new Date(transaction.date).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      description: transaction.description || "",
      paymentMethod: transaction.paymentMethod || "cash",
    });

    setShowEditModal(true);
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Update transaction
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      alert("Please enter a transaction title.");
      return;
    }

    if (!formData.amount || Number(formData.amount) <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    try {
      setSaving(true);

      await updateExpense(selectedId, {
        ...formData,
        amount: Number(formData.amount),
      });

      alert("Transaction updated successfully!");

      setShowEditModal(false);
      setSelectedId(null);

      await fetchTransactions();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to update transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete transaction
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    try {
      await deleteExpense(id);

      setTransactions((previous) =>
        previous.filter((item) => item._id !== id)
      );

      alert("Transaction deleted successfully!");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to delete transaction."
      );
    }
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setDateFilter("");
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Format date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="transactions-layout">

      {/* Sidebar */}
      <aside className="transactions-sidebar">

        <div className="transactions-logo">
          <div className="logo-icon">
            <Wallet size={23} />
          </div>

          <h2>ExpenseFlow</h2>
        </div>

        <nav className="transactions-nav">

          <Link to="/dashboard" className="nav-item">
            <Wallet size={19} />
            Dashboard
          </Link>

          <Link
            to="/transactions"
            className="nav-item active"
          >
            <TrendingUp size={19} />
            Transactions
          </Link>

          <Link to="/dashboard" className="nav-item">
            <TrendingDown size={19} />
            Analytics
          </Link>

        </nav>

        <Link to="/login" className="transactions-logout">
          Logout
        </Link>

      </aside>

      {/* Main Content */}
      <main className="transactions-main">

        <div className="transactions-header">

          <div>
            <h1>Transactions</h1>
            <p>Manage all your income and expenses in one place.</p>
          </div>

          <Link
            to="/add-transaction"
            className="add-transaction-btn"
          >
            <Plus size={19} />
            Add Transaction
          </Link>

        </div>

        {/* Summary Cards */}
        <section className="transaction-summary">

          <div className="transaction-summary-card">

            <div className="summary-icon income-icon">
              <TrendingUp size={23} />
            </div>

            <div>
              <p>Total Income</p>
              <h2>{formatCurrency(totalIncome)}</h2>
            </div>

          </div>

          <div className="transaction-summary-card">

            <div className="summary-icon expense-icon">
              <TrendingDown size={23} />
            </div>

            <div>
              <p>Total Expenses</p>
              <h2>{formatCurrency(totalExpenses)}</h2>
            </div>

          </div>

          <div className="transaction-summary-card">

            <div className="summary-icon balance-icon">
              <Wallet size={23} />
            </div>

            <div>
              <p>Available Balance</p>
              <h2>{formatCurrency(balance)}</h2>
            </div>

          </div>

        </section>

        {/* Search and Filters */}
        <section className="transaction-filter-section">

          <div className="transaction-search">

            <Search size={20} />

            <input
              type="text"
              placeholder="Search by title or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <div className="filter-controls">

            <div className="filter-item">
              <Filter size={17} />

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <select
              className="category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}

            </select>

            <input
              type="date"
              className="date-filter"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />

            <button
              className="clear-filter-btn"
              onClick={clearFilters}
              type="button"
              title="Clear filters"
            >
              <RefreshCw size={17} />
              Clear
            </button>

          </div>

        </section>

        {/* Transaction List */}
        <section className="transaction-table-section">

          <div className="transaction-table-header">

            <div>
              <h2>All Transactions</h2>

              <p>
                {filteredTransactions.length} transactions found
              </p>
            </div>

          </div>

          {loading ? (

            <div className="transaction-message">
              Loading transactions...
            </div>

          ) : error ? (

            <div className="transaction-error">
              {error}

              <button onClick={fetchTransactions}>
                Try Again
              </button>
            </div>

          ) : filteredTransactions.length === 0 ? (

            <div className="transaction-message">
              <Wallet size={38} />

              <h3>No transactions found</h3>

              <p>
                Try changing your search or filters.
              </p>
            </div>

          ) : (

            <div className="transaction-table-wrapper">

              <table className="transaction-table">

                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Payment</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredTransactions.map((transaction) => (

                    <tr key={transaction._id}>

                      <td>
                        <div className="transaction-title-cell">

                          <div
                            className={`transaction-type-icon ${
                              transaction.type === "income"
                                ? "income-icon"
                                : "expense-icon"
                            }`}
                          >
                            {transaction.type === "income" ? (
                              <ArrowUpRight size={19} />
                            ) : (
                              <ArrowDownRight size={19} />
                            )}
                          </div>

                          <div>
                            <strong>{transaction.title}</strong>

                            <span>
                              {transaction.description || "No description"}
                            </span>
                          </div>

                        </div>
                      </td>

                      <td>
                        <span className="category-badge">
                          {transaction.category}
                        </span>
                      </td>

                      <td>{formatDate(transaction.date)}</td>

                      <td>
                        {String(
                          transaction.paymentMethod || "cash"
                        ).replace("_", " ")}
                      </td>

                      <td>
                        <span
                          className={`type-badge ${
                            transaction.type === "income"
                              ? "income-badge"
                              : "expense-badge"
                          }`}
                        >
                          {transaction.type}
                        </span>
                      </td>

                      <td>
                        <strong
                          className={
                            transaction.type === "income"
                              ? "income-amount"
                              : "expense-amount"
                          }
                        >
                          {transaction.type === "income" ? "+" : "-"}
                          {formatCurrency(transaction.amount)}
                        </strong>
                      </td>

                      <td>
                        <div className="transaction-actions">

                          <button
                            className="edit-action"
                            onClick={() => handleEdit(transaction)}
                            title="Edit transaction"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            className="delete-action"
                            onClick={() => handleDelete(transaction._id)}
                            title="Delete transaction"
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

      </main>

      {/* Edit Transaction Modal */}
      {showEditModal && (

        <div
          className="edit-modal-overlay"
          onClick={() => setShowEditModal(false)}
        >

          <div
            className="edit-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="edit-modal-header">

              <div>
                <h2>Edit Transaction</h2>
                <p>Update your transaction details.</p>
              </div>

              <button
                className="close-modal-btn"
                onClick={() => setShowEditModal(false)}
                type="button"
              >
                <X size={21} />
              </button>

            </div>

            <form onSubmit={handleUpdate}>

              <div className="edit-form-group">
                <label>Transaction Title</label>

                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="edit-form-group">
                <label>Amount (₹)</label>

                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              <div className="edit-form-row">

                <div className="edit-form-group">
                  <label>Type</label>

                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>

                <div className="edit-form-group">
                  <label>Category</label>

                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="edit-form-row">

                <div className="edit-form-group">
                  <label>Date</label>

                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                  />
                </div>

                <div className="edit-form-group">
                  <label>Payment Method</label>

                  <select
                    name="paymentMethod"
                    value={formData.paymentMethod}
                    onChange={handleChange}
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>

              </div>

              <div className="edit-form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                />
              </div>

              <div className="edit-modal-actions">

                <button
                  type="button"
                  className="cancel-edit-btn"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-edit-btn"
                  disabled={saving}
                >
                  {saving ? "Updating..." : "Save Changes"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Transactions;