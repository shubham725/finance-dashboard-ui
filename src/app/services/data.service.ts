import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest, map } from 'rxjs';
import {
  DEFAULT_CATEGORIES,
  Transaction,
  TransactionType,
  UserRole,
} from '../models/transaction.model';

export type TransactionTypeFilter = 'All' | TransactionType;

export type TransactionSortKey = 'date' | 'amount' | 'category' | 'type';
export type TransactionSortDirection = 'asc' | 'desc';

export interface TransactionQueryState {
  searchText: string;
  typeFilter: TransactionTypeFilter;
  sort: { key: TransactionSortKey; direction: TransactionSortDirection };
}

export interface DashboardTotals {
  income: number;
  expenses: number;
  balance: number;
}

export interface TimeSeriesChartModel {
  labels: string[];
  values: number[];
}

export interface SpendingByCategoryChartModel {
  labels: string[];
  values: number[];
}

export interface InsightsModel {
  highestSpendingCategory?: { category: string; amount: number };
  categoryComparisonMessage?: string;
  monthlyExpenseComparison?: {
    current: number;
    last: number;
    percentChange: number | null; // null means "not comparable"
    direction: 'up' | 'down' | 'flat';
  };
}

const STORAGE_KEYS = {
  transactions: 'finance-dashboard:transactions',
  role: 'finance-dashboard:role',
  darkMode: 'finance-dashboard:darkMode',
};

function safeParseJson<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDate(isoDate: string): Date {
  // Use yyyy-mm-dd parsing to avoid timezone surprises.
  return new Date(`${isoDate}T00:00:00`);
}

function createId(): string {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function sum(nums: number[]): number {
  return nums.reduce((acc, n) => acc + n, 0);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const DUMMY_TRANSACTIONS: Transaction[] = [
  // 6 months-ish of expenses + some income.
  { id: 't1', date: '2026-01-03', amount: 5000, category: 'Salary', type: 'Income' },
  { id: 't2', date: '2026-01-05', amount: 420, category: 'Bills', type: 'Expense' },
  { id: 't3', date: '2026-01-09', amount: 180, category: 'Food', type: 'Expense' },
  { id: 't4', date: '2026-01-15', amount: 95, category: 'Shopping', type: 'Expense' },
  { id: 't5', date: '2026-01-22', amount: 120, category: 'Health', type: 'Expense' },
  { id: 't6', date: '2026-01-28', amount: 140, category: 'Travel', type: 'Expense' },

  { id: 't7', date: '2026-02-03', amount: 5000, category: 'Salary', type: 'Income' },
  { id: 't8', date: '2026-02-06', amount: 450, category: 'Bills', type: 'Expense' },
  { id: 't9', date: '2026-02-10', amount: 210, category: 'Food', type: 'Expense' },
  { id: 't10', date: '2026-02-18', amount: 160, category: 'Shopping', type: 'Expense' },
  { id: 't11', date: '2026-02-24', amount: 70, category: 'Entertainment', type: 'Expense' },
  { id: 't12', date: '2026-02-27', amount: 110, category: 'Travel', type: 'Expense' },

  { id: 't13', date: '2026-03-03', amount: 5000, category: 'Salary', type: 'Income' },
  { id: 't14', date: '2026-03-06', amount: 420, category: 'Bills', type: 'Expense' },
  { id: 't15', date: '2026-03-10', amount: 240, category: 'Food', type: 'Expense' },
  { id: 't16', date: '2026-03-16', amount: 110, category: 'Shopping', type: 'Expense' },
  { id: 't17', date: '2026-03-20', amount: 95, category: 'Health', type: 'Expense' },
  { id: 't18', date: '2026-03-25', amount: 120, category: 'Entertainment', type: 'Expense' },

  { id: 't19', date: '2026-04-03', amount: 5200, category: 'Salary', type: 'Income' },
  { id: 't20', date: '2026-04-05', amount: 460, category: 'Bills', type: 'Expense' },
  { id: 't21', date: '2026-04-09', amount: 300, category: 'Food', type: 'Expense' },
  { id: 't22', date: '2026-04-13', amount: 155, category: 'Shopping', type: 'Expense' },
  { id: 't23', date: '2026-04-19', amount: 80, category: 'Health', type: 'Expense' },
  { id: 't24', date: '2026-04-22', amount: 140, category: 'Travel', type: 'Expense' },
  { id: 't25', date: '2026-04-26', amount: 110, category: 'Entertainment', type: 'Expense' },
];

@Injectable({ providedIn: 'root' })
export class DataService {
  readonly categories = DEFAULT_CATEGORIES;

  private readonly roleSubject = new BehaviorSubject<UserRole>(
    safeParseJson<UserRole>(localStorage.getItem(STORAGE_KEYS.role)) ?? 'Viewer',
  );
  readonly role$ = this.roleSubject.asObservable();

  private readonly darkModeSubject = new BehaviorSubject<boolean>(
    safeParseJson<boolean>(localStorage.getItem(STORAGE_KEYS.darkMode)) ?? false,
  );
  readonly darkMode$ = this.darkModeSubject.asObservable();

  private readonly transactionsSubject = new BehaviorSubject<Transaction[]>(
    safeParseJson<Transaction[]>(localStorage.getItem(STORAGE_KEYS.transactions)) ?? DUMMY_TRANSACTIONS,
  );
  readonly transactions$ = this.transactionsSubject.asObservable();

  private readonly querySubject = new BehaviorSubject<TransactionQueryState>({
    searchText: '',
    typeFilter: 'All',
    sort: { key: 'date', direction: 'desc' },
  });
  readonly query$ = this.querySubject.asObservable();

  readonly filteredTransactions$ = combineLatest([
    this.transactions$,
    this.query$,
  ]).pipe(
    map(([transactions, query]) => {
      const search = query.searchText.trim().toLowerCase();

      let result = [...transactions];

      if (query.typeFilter !== 'All') {
        result = result.filter((t) => t.type === query.typeFilter);
      }

      if (search) {
        result = result.filter((t) => {
          const haystack = `${t.date} ${t.amount} ${t.category} ${t.type} ${t.notes ?? ''}`.toLowerCase();
          return haystack.includes(search);
        });
      }

      const { key, direction } = query.sort;
      const dir = direction === 'asc' ? 1 : -1;

      result.sort((a, b) => {
        let av: string | number;
        let bv: string | number;
        switch (key) {
          case 'date':
            av = a.date;
            bv = b.date;
            break;
          case 'amount':
            av = a.amount;
            bv = b.amount;
            break;
          case 'category':
            av = a.category.toLowerCase();
            bv = b.category.toLowerCase();
            break;
          case 'type':
            av = a.type.toLowerCase();
            bv = b.type.toLowerCase();
            break;
          default:
            av = a.date;
            bv = b.date;
        }

        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
      });

      return result;
    }),
  );

  readonly totals$ = this.transactions$.pipe(
    map((transactions): DashboardTotals => {
      const income = sum(transactions.filter((t) => t.type === 'Income').map((t) => t.amount));
      const expenses = sum(transactions.filter((t) => t.type === 'Expense').map((t) => t.amount));
      const balance = income - expenses;
      return { income: round2(income), expenses: round2(expenses), balance: round2(balance) };
    }),
  );

  readonly timeSeriesChart$ = this.transactions$.pipe(
    map((transactions): TimeSeriesChartModel => {
      const now = new Date();
      const months = 6;
      const labels: string[] = [];
      const values: number[] = [];

      // Build months from oldest -> newest for a left-to-right trend.
      for (let offset = months - 1; offset >= 0; offset--) {
        const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const monthLabel = d.toLocaleString(undefined, { month: 'short' });
        const monthIndex = d.getMonth();
        const year = d.getFullYear();

        const monthIncome = sum(
          transactions
            .filter((t) => {
              const dt = parseIsoDate(t.date);
              return dt.getFullYear() === year && dt.getMonth() === monthIndex && t.type === 'Income';
            })
            .map((t) => t.amount),
        );
        const monthExpense = sum(
          transactions
            .filter((t) => {
              const dt = parseIsoDate(t.date);
              return dt.getFullYear() === year && dt.getMonth() === monthIndex && t.type === 'Expense';
            })
            .map((t) => t.amount),
        );

        labels.push(monthLabel);
        values.push(round2(monthIncome - monthExpense));
      }

      return { labels, values };
    }),
  );

  readonly spendingByCategoryChart$ = this.transactions$.pipe(
    map((transactions): SpendingByCategoryChartModel => {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      const expenseByCategory = new Map<string, number>();
      for (const t of transactions) {
        if (t.type !== 'Expense') continue;
        const dt = parseIsoDate(t.date);
        if (dt.getFullYear() !== currentYear || dt.getMonth() !== currentMonth) continue;
        expenseByCategory.set(t.category, (expenseByCategory.get(t.category) ?? 0) + t.amount);
      }

      const entries = Array.from(expenseByCategory.entries()).sort((a, b) => b[1] - a[1]);
      return {
        labels: entries.map((e) => e[0]),
        values: entries.map((e) => round2(e[1])),
      };
    }),
  );

  readonly insights$ = this.transactions$.pipe(
    map((transactions): InsightsModel => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
      const lastYear = lastMonthDate.getFullYear();
      const lastMonth = lastMonthDate.getMonth();

      const currentExpenses = transactions.filter((t) => {
        if (t.type !== 'Expense') return false;
        const dt = parseIsoDate(t.date);
        return dt.getFullYear() === currentYear && dt.getMonth() === currentMonth;
      });

      const lastExpenses = transactions.filter((t) => {
        if (t.type !== 'Expense') return false;
        const dt = parseIsoDate(t.date);
        return dt.getFullYear() === lastYear && dt.getMonth() === lastMonth;
      });

      const currentTotalExpenses = sum(currentExpenses.map((t) => t.amount));
      const lastTotalExpenses = sum(lastExpenses.map((t) => t.amount));

      const expenseByCategoryCurrent = new Map<string, number>();
      for (const t of currentExpenses) {
        expenseByCategoryCurrent.set(t.category, (expenseByCategoryCurrent.get(t.category) ?? 0) + t.amount);
      }

      const highest = Array.from(expenseByCategoryCurrent.entries()).sort((a, b) => b[1] - a[1])[0];
      const highestCategory = highest ? highest[0] : undefined;
      const highestAmount = highest ? round2(highest[1]) : undefined;

      let categoryComparisonMessage: string | undefined;
      if (highestCategory) {
        const current = round2(expenseByCategoryCurrent.get(highestCategory) ?? 0);
        const last = round2(
          lastExpenses.filter((t) => t.category === highestCategory).reduce((acc, t) => acc + t.amount, 0),
        );

        if (last === 0 && current > 0) {
          categoryComparisonMessage = `You started spending on ${highestCategory} this month.`;
        } else if (last === 0 && current === 0) {
          categoryComparisonMessage = `No ${highestCategory} expenses found yet.`;
        } else {
          const percent = ((current - last) / last) * 100;
          const absPercent = Math.abs(Math.round(percent));
          const moreOrLess = percent >= 0 ? 'more' : 'less';
          categoryComparisonMessage = `You spent ${absPercent}% ${moreOrLess} on ${highestCategory} this month`;
        }
      }

      let monthlyExpenseComparison: InsightsModel['monthlyExpenseComparison'] | undefined;
      if (lastTotalExpenses === 0 && currentTotalExpenses === 0) {
        monthlyExpenseComparison = undefined;
      } else if (lastTotalExpenses === 0 && currentTotalExpenses > 0) {
        monthlyExpenseComparison = {
          current: round2(currentTotalExpenses),
          last: round2(lastTotalExpenses),
          percentChange: null,
          direction: 'up',
        };
      } else {
        const percent = ((currentTotalExpenses - lastTotalExpenses) / lastTotalExpenses) * 100;
        const direction: NonNullable<InsightsModel['monthlyExpenseComparison']>['direction'] =
          percent > 1 ? 'up' : percent < -1 ? 'down' : 'flat';
        monthlyExpenseComparison = {
          current: round2(currentTotalExpenses),
          last: round2(lastTotalExpenses),
          percentChange: round2(percent),
          direction,
        };
      }

      return {
        highestSpendingCategory:
          highestCategory && highestAmount != null ? { category: highestCategory, amount: highestAmount } : undefined,
        categoryComparisonMessage,
        monthlyExpenseComparison,
      };
    }),
  );

  setRole(role: UserRole): void {
    this.roleSubject.next(role);
    localStorage.setItem(STORAGE_KEYS.role, JSON.stringify(role));
  }

  setDarkMode(isDark: boolean): void {
    this.darkModeSubject.next(isDark);
    localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(isDark));
  }

  toggleDarkMode(): void {
    this.setDarkMode(!this.darkModeSubject.value);
  }

  setSearchText(searchText: string): void {
    this.querySubject.next({ ...this.querySubject.value, searchText });
  }

  setTypeFilter(typeFilter: TransactionTypeFilter): void {
    this.querySubject.next({ ...this.querySubject.value, typeFilter });
  }

  setSort(sort: TransactionQueryState['sort']): void {
    this.querySubject.next({ ...this.querySubject.value, sort });
  }

  addTransaction(partial: Omit<Transaction, 'id'>): void {
    const tx: Transaction = { ...partial, id: createId() };
    this.transactionsSubject.next([tx, ...this.transactionsSubject.value]);
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(this.transactionsSubject.value));
  }

  updateTransaction(updated: Transaction): void {
    const next = this.transactionsSubject.value.map((t) => (t.id === updated.id ? updated : t));
    this.transactionsSubject.next(next);
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(next));
  }

  exportCsv(transactions: Transaction[]): void {
    const headers = ['Date', 'Amount', 'Category', 'Type'];
    const rows = transactions.map((t) => [
      t.date,
      t.amount.toFixed(2),
      t.category,
      t.type,
    ]);

    // CSV escaping: wrap values with quotes if they contain comma/quote/newline.
    const escape = (value: unknown) => {
      const s = String(value ?? '');
      if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Convenience for components that need current query/sort without subscriptions.
  getQuerySnapshot(): TransactionQueryState {
    return this.querySubject.value;
  }

  // Convenience for creating date defaults in forms.
  todayIsoDate(): string {
    return toIsoDate(new Date());
  }
}

