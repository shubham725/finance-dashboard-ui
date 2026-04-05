export type TransactionType = 'Income' | 'Expense';
export type UserRole = 'Viewer' | 'Admin';

export interface Transaction {
  id: string;
  /**
   * ISO date string (yyyy-mm-dd). Using a string keeps the UI simple and
   * serializes cleanly to localStorage.
   */
  date: string;
  amount: number;
  category: string;
  type: TransactionType;
  notes?: string;
}

export const DEFAULT_CATEGORIES: string[] = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Salary',
];

