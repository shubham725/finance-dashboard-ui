import { AsyncPipe, CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { DataService, TransactionSortDirection, TransactionSortKey, TransactionTypeFilter } from '../../services/data.service';
import { Transaction, TransactionType, UserRole } from '../../models/transaction.model';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, AsyncPipe, CurrencyPipe],
  templateUrl: './transactions.component.html',
  styleUrl: './transactions.component.css',
})
export class TransactionsComponent implements OnInit, OnDestroy {
  readonly role$!: import('rxjs').Observable<UserRole>;
  readonly categories: string[] = [];

  filteredTransactions: Transaction[] = [];

  // Query controls
  searchTextControl!: FormControl<string>;
  typeFilterControl!: FormControl<TransactionTypeFilter>;

  // Sorting (mirrors service query state)
  sortKey: TransactionSortKey = 'date';
  sortDirection: TransactionSortDirection = 'desc';

  // Transaction add/edit modal
  modalOpen = false;
  modalMode: 'add' | 'edit' = 'add';
  editingId: string | null = null;

  transactionForm!: FormGroup;

  private readonly subs = new Subscription();

  constructor(
    private readonly data: DataService,
    private readonly fb: FormBuilder,
  ) {
    this.role$ = this.data.role$;
    this.categories = this.data.categories;

    this.searchTextControl = this.fb.nonNullable.control<string>('');
    this.typeFilterControl = this.fb.nonNullable.control<TransactionTypeFilter>('All');

    this.transactionForm = this.fb.group({
      date: ['', Validators.required],
      amount: [0, [Validators.required, Validators.min(0.01)]],
      category: ['', Validators.required],
      type: ['Expense' as TransactionType, Validators.required],
      notes: [''],
    });
  }

  ngOnInit(): void {
    const snapshot = this.data.getQuerySnapshot();
    this.searchTextControl.setValue(snapshot.searchText, { emitEvent: false });
    this.typeFilterControl.setValue(snapshot.typeFilter, { emitEvent: false });
    this.sortKey = snapshot.sort.key;
    this.sortDirection = snapshot.sort.direction;

    this.subs.add(
      this.data.filteredTransactions$.subscribe((txs) => {
        this.filteredTransactions = txs;
      }),
    );

    this.subs.add(
      this.data.query$.subscribe((q) => {
        this.sortKey = q.sort.key;
        this.sortDirection = q.sort.direction;
      }),
    );

    this.subs.add(
      this.searchTextControl.valueChanges
        .pipe(debounceTime(200), distinctUntilChanged())
        .subscribe((value) => this.data.setSearchText(value)),
    );

    this.subs.add(
      this.typeFilterControl.valueChanges.subscribe((value) => this.data.setTypeFilter(value)),
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  getSortIndicator(key: TransactionSortKey): string {
    if (this.sortKey !== key) return '';
    return this.sortDirection === 'asc' ? '^' : 'v';
  }

  onSort(key: TransactionSortKey): void {
    const current = this.data.getQuerySnapshot();
    const direction =
      current.sort.key === key ? (current.sort.direction === 'asc' ? 'desc' : 'asc') : 'desc';
    this.data.setSort({ key, direction });
  }

  openAddModal(): void {
    this.modalMode = 'add';
    this.editingId = null;
    this.transactionForm.reset({
      date: this.data.todayIsoDate(),
      amount: 0,
      category: '',
      type: 'Expense',
      notes: '',
    });
    this.modalOpen = true;
  }

  openEditModal(tx: Transaction): void {
    this.modalMode = 'edit';
    this.editingId = tx.id;
    this.transactionForm.reset({
      date: tx.date,
      amount: tx.amount,
      category: tx.category,
      type: tx.type,
      notes: tx.notes ?? '',
    });
    this.modalOpen = true;
  }

  closeModal(): void {
    this.modalOpen = false;
    this.editingId = null;
  }

  submitModal(): void {
    if (this.transactionForm.invalid) {
      this.transactionForm.markAllAsTouched();
      return;
    }

    const raw = this.transactionForm.getRawValue();
    const amount = Number(raw.amount);
    const payload: Omit<Transaction, 'id'> = {
      date: raw.date!,
      amount,
      category: raw.category!,
      type: raw.type!,
      notes: raw.notes?.trim() ? raw.notes.trim() : undefined,
    };

    if (this.modalMode === 'add') {
      this.data.addTransaction(payload);
    } else {
      const id = this.editingId;
      if (!id) return;
      this.data.updateTransaction({ id, ...payload });
    }

    this.modalOpen = false;
    this.editingId = null;
  }

  exportCsv(): void {
    this.data.exportCsv(this.filteredTransactions);
  }

  trackById(_index: number, tx: Transaction): string {
    return tx.id;
  }
}

