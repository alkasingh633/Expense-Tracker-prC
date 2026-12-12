export type Transaction = {
  _id: string;
  title: string;
  amount: number;
  category: string;
  type: "income" | "expense";
  date: string;
  description?: string;
  paymentMethod: string;
};

export type Budget = {
  _id: string;
  category: string;
  monthlyLimit: number;
  spent?: number;
  percentage?: number;
};
export type Summary = {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byCategory: { category: string; total: number }[];
  byMonth: { year: number; month: number; type: string; total: number }[];
  dailySpend: { date: string; total: number }[];
  byPaymentMethod: { paymentMethod: string; total: number }[];
  topExpenses: Pick<
    Transaction,
    "_id" | "title" | "amount" | "date" | "category"
  >[];
};
export type Paginated<T> = {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
export type User = {
  id: string;
  name: string;
  email: string;
  profileImage?: string;
};
