import { Component } from '@angular/core';
import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { DashboardChartsComponent } from './charts.component';
import { InsightsComponent } from '../insights/insights.component';
import { TransactionsComponent } from '../transactions/transactions.component';
import { Observable } from 'rxjs';
import { DataService, type DashboardTotals } from '../../services/data.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AsyncPipe, CurrencyPipe, DashboardChartsComponent, InsightsComponent, TransactionsComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  readonly totals$: Observable<DashboardTotals>;

  constructor(private readonly data: DataService) {
    this.totals$ = this.data.totals$;
  }
}

