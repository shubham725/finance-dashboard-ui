import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { Chart } from 'chart.js/auto';
import { DataService, SpendingByCategoryChartModel, TimeSeriesChartModel } from '../../services/data.service';

@Component({
  selector: 'app-dashboard-charts',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './charts.component.html',
  styleUrl: './charts.component.css',
})
export class DashboardChartsComponent implements AfterViewInit, OnDestroy {
  @ViewChild('timeChartCanvas', { static: true })
  private readonly timeChartCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('categoryChartCanvas', { static: true })
  private readonly categoryChartCanvas!: ElementRef<HTMLCanvasElement>;

  private timeChart?: Chart;
  private categoryChart?: Chart;

  timeModel: TimeSeriesChartModel = { labels: [], values: [] };
  categoryModel: SpendingByCategoryChartModel = { labels: [], values: [] };

  private readonly subs = new Subscription();

  constructor(private readonly data: DataService) {}

  ngAfterViewInit(): void {
    this.initCharts();

    this.subs.add(
      this.data.timeSeriesChart$.subscribe((model) => {
        this.timeModel = model;
        this.syncTimeChart();
      }),
    );

    this.subs.add(
      this.data.spendingByCategoryChart$.subscribe((model) => {
        this.categoryModel = model;
        this.syncCategoryChart();
      }),
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.timeChart?.destroy();
    this.categoryChart?.destroy();
  }

  private initCharts(): void {
    const timeCtx = this.timeChartCanvas.nativeElement.getContext('2d');
    const categoryCtx = this.categoryChartCanvas.nativeElement.getContext('2d');
    if (!timeCtx || !categoryCtx) return;

    // Line chart: monthly balance (income - expenses).
    this.timeChart = new Chart(timeCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Monthly Balance (USD)',
            data: [],
            tension: 0.35,
            borderWidth: 2,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.15)',
            pointRadius: 3,
            pointHoverRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true },
          tooltip: { enabled: true },
        },
        scales: {
          y: {
            beginAtZero: false,
            ticks: { precision: 0 },
          },
        },
      },
    });

    // Doughnut chart: current month expense by category.
    this.categoryChart = new Chart(categoryCtx, {
      type: 'doughnut',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Spending by Category',
            data: [],
            backgroundColor: [
              '#4f46e5',
              '#f97316',
              '#ef4444',
              '#10b981',
              '#3b82f6',
              '#a855f7',
              '#f59e0b',
            ],
            borderColor: '#ffffff',
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { enabled: true },
        },
      },
    });
  }

  private syncTimeChart(): void {
    if (!this.timeChart) return;
    this.timeChart.data.labels = this.timeModel.labels;
    const ds = this.timeChart.data.datasets[0];
    ds.data = [...this.timeModel.values];
    this.timeChart.update();
  }

  private syncCategoryChart(): void {
    if (!this.categoryChart) return;
    const ds = this.categoryChart.data.datasets[0];

    if (this.categoryModel.labels.length === 0) {
      // Chart.js can be finicky with fully-empty doughnut data, so we give it a dummy value.
      this.categoryChart.data.labels = ['No data'];
      ds.data = [0];
    } else {
      this.categoryChart.data.labels = this.categoryModel.labels;
      ds.data = [...this.categoryModel.values];
    }

    this.categoryChart.update();
  }
}

