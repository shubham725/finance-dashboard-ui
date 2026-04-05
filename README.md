# Finance Dashboard UI

Frontend-only finance dashboard built for an **internship assignment**: summary metrics, charts, transactions with search/filter/sort, simulated **Viewer / Admin** roles, insights, and centralized state (RxJS + `localStorage`).

## Tech stack

- **Angular** 20 (standalone components, routing)
- **Bootstrap** 5 (layout + components)
- **Chart.js** 4 (line + doughnut charts)
- **RxJS** (`BehaviorSubject`, `combineLatest`, derived streams)
- **TypeScript**

## Quick start

```bash
cd finance-dashboard-ui
npm install
npm start
```

Open **http://localhost:4200/** (dev server with live reload).

Production build:

```bash
npm run build
```

Output: `dist/finance-dashboard-ui/`.

## How this maps to the assignment

| Requirement | Implementation |
|-------------|----------------|
| **Dashboard overview** | Cards: **Total Balance**, **Total Income**, **Total Expenses** (`dashboard.component` + `DataService.totals$`). |
| **Time-based visualization** | **Line chart**: last 6 months **monthly balance** (income − expenses) via `timeSeriesChart$` + `charts.component`. |
| **Categorical visualization** | **Doughnut chart**: **current month** expense by category via `spendingByCategoryChart$`. |
| **Transactions** | Table: **Date**, **Amount**, **Category**, **Type**; **search**, **Income/Expense/All filter**, **click-to-sort** columns. |
| **Role-based UI (simulated)** | Header **Role** dropdown: **Viewer** (read-only) vs **Admin** (Add + Edit modal). No backend. |
| **Insights** | Highest spending category, category vs last month message, total expense month-over-month (`insights$`). |
| **State management** | `DataService`: transactions, filters/sort, role, dark mode; derived observables for UI and charts. |
| **UI / UX** | Responsive layout, empty states (“No transactions found”, chart placeholders), dark/light theming. |

## Optional enhancements (included)

- **Dark mode** — toggle in header; persisted in `localStorage` (`finance-dashboard:darkMode`). Theme also applied on `<html>` for consistent Bootstrap/table colors.
- **Persistence** — transactions + role (+ dark mode) saved under `finance-dashboard:*` keys.
- **Export** — **Export CSV** of the **currently filtered** transaction list.
- **Animations** — light CSS transitions on surfaces/cards/theme (no heavy animation library).

**Not included (optional in brief):** mock HTTP API (data is in-memory + `localStorage`); advanced grouping beyond category charts.

## Project structure (high level)

```text
src/app/
  app.ts / app.css          — shell: header (role + theme), router-outlet
  app.routes.ts             — default route → dashboard
  models/transaction.model.ts
  services/data.service.ts  — state, mock data, charts/insights derivations, CSV export
  components/
    dashboard/              — overview cards + hosts charts, insights, transactions
    dashboard/charts.*      — Chart.js line + doughnut
    insights/               — insight cards
    transactions/           — table, filters, modal add/edit
```

## State management approach

- **`BehaviorSubject`** holds: transactions, query (search / type filter / sort), role, dark mode.
- **`combineLatest` + `map`** produces `filteredTransactions$` for the table.
- **Derived streams**: `totals$`, `timeSeriesChart$`, `spendingByCategoryChart$`, `insights$`.
- Components subscribe via **`async` pipe** or small subscriptions where imperative (e.g. Chart.js lifecycle).

## Assumptions

- Amounts are **positive numbers**; **type** (`Income` / `Expense`) drives sign semantics in totals.
- Dates are **ISO `yyyy-mm-dd`** strings for simple sorting and `localStorage` serialization.
- **No backend**; suitable for demo and evaluation only.

## Author / submission note

For reviewers: this README is the **feature and setup** summary requested in the assignment documentation criteria. If you deploy (e.g. Vercel, Netlify, GitHub Pages), add the live URL here and in your submission form.
