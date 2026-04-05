import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { Observable } from 'rxjs';
import { InsightsModel, DataService } from '../../services/data.service';

@Component({
  selector: 'app-insights',
  standalone: true,
  imports: [CommonModule, AsyncPipe, CurrencyPipe],
  templateUrl: './insights.component.html',
  styleUrl: './insights.component.css',
})
export class InsightsComponent {
  readonly insights$: Observable<InsightsModel>;

  constructor(private readonly data: DataService) {
    this.insights$ = this.data.insights$;
  }

  formatMonthlyComparison(insights: NonNullable<InsightsModel['monthlyExpenseComparison']>): string {
    const current = Math.round(insights.current);
    const last = Math.round(insights.last);

    if (insights.percentChange == null) {
      if (insights.direction === 'up') return `Expenses increased from $${last} last month to $${current} this month.`;
      if (insights.direction === 'down') return `Expenses decreased from $${last} last month to $${current} this month.`;
      return `Expenses are unchanged this month.`;
    }

    const pct = Math.round(insights.percentChange);
    if (insights.direction === 'up') {
      return `Your total expenses are up ${Math.abs(pct)}% this month (from $${last} to $${current}).`;
    }
    if (insights.direction === 'down') {
      return `Your total expenses are down ${Math.abs(pct)}% this month (from $${last} to $${current}).`;
    }
    return `Your total expenses are roughly flat this month (from $${last} to $${current}).`;
  }
}

