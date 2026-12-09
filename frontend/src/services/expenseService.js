import API from "./api";

// Get all transactions
export const getExpenses = async () => {
  const response = await API.get("/expenses");
  return response.data.expenses;
};

// Add a transaction
export const addExpense = async (expenseData) => {
  const response = await API.post("/expenses", expenseData);
  return response.data.expense;
};

// Update a transaction
export const updateExpense = async (id, expenseData) => {
  const response = await API.put(`/expenses/${id}`, expenseData);
  return response.data.expense;
};

// Delete a transaction
export const deleteExpense = async (id) => {
  const response = await API.delete(`/expenses/${id}`);
  return response.data;
};