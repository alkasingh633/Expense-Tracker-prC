import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Wallet } from "lucide-react";
import { addExpense } from "../services/expenseService";
import "./AddTransaction.css";
import { toast } from 'react-hot-toast';

function AddTransaction() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    category: "Food",
    type: "expense",
    date: new Date().toISOString().split("T")[0],
    description: "",
    paymentMethod: "cash",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (Number(formData.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }

    try {
      setLoading(true);

      await addExpense({
        ...formData,
        amount: Number(formData.amount),
      });

      // alert("Transaction added successfully!");
      toast.success("Transaction added successfully!",3000);


      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add transaction. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="transaction-page">
      <div className="transaction-card">

        <Link to="/dashboard" className="back-link">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="transaction-heading">
          <div className="transaction-heading-icon">
            <Wallet size={28} />
          </div>

          <h1>Add Transaction</h1>
          <p>Record your income and expenses easily.</p>
        </div>

        {error && <div className="transaction-error">{error}</div>}

        <form onSubmit={handleSubmit}>

          <div className="transaction-form-group">
            <label>Transaction Type</label>

            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="transaction-form-group">
            <label>Title</label>

            <input
              type="text"
              name="title"
              placeholder="Enter transaction title"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="transaction-form-group">
            <label>Amount (₹)</label>

            <input
              type="number"
              name="amount"
              placeholder="Enter amount"
              min="0.01"
              step="0.01"
              value={formData.amount}
              onChange={handleChange}
              required
            />
          </div>

          <div className="transaction-form-group">
            <label>Category</label>

            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
            >
              <option value="Food">Food</option>
              <option value="Shopping">Shopping</option>
              <option value="Travel">Travel</option>
              <option value="Bills">Bills</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Health">Health</option>
              <option value="Education">Education</option>
              <option value="Groceries">Groceries</option>
              <option value="Rent">Rent</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="transaction-form-group">
            <label>Date</label>

            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="transaction-form-group">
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

          <div className="transaction-form-group">
            <label>Description</label>

            <textarea
              name="description"
              placeholder="Enter description (optional)"
              value={formData.description}
              onChange={handleChange}
              rows="3"
            />
          </div>

          <button
            type="submit"
            className="save-transaction-button"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Transaction"}
          </button>

        </form>
      </div>
    </div>
  );
}

export default AddTransaction;