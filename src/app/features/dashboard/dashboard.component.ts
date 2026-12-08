import { Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BaseChartDirective, provideCharts } from 'ng2-charts';
import {
  ArcElement, CategoryScale, ChartData, ChartOptions, DoughnutController, Filler, Legend,
  LinearScale, LineController, LineElement, PointElement, Tooltip,
} from 'chart.js';
import { TransactionService } from '../../core/services/transaction.service';
import { Transaction } from '../../core/models/transaction.model';
import { Timestamp } from '@angular/fire/firestore';
import { getDemoTransactions } from './demo-transactions';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideCharts({
    registerables: [
      ArcElement, CategoryScale, DoughnutController, Filler, Legend,
      LinearScale, LineController, LineElement, PointElement, Tooltip,
    ],
  })],
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    BaseChartDirective,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private destroyRef = inject(DestroyRef);
  readonly isDemo = inject(ActivatedRoute).snapshot.data['demo'] === true;

  loading = signal(true);
  loadError = signal(false);
  hasRecentActivity = signal(false);
  monthlyIncome = signal(0);
  monthlyExpenses = signal(0);
  balance = signal(0);
  savingsRate = signal(0);
  recentTransactions = signal<Transaction[]>([]);

  lineChartData = signal<ChartData<'line'>>({ labels: [], datasets: [] });
  doughnutChartData = signal<ChartData<'doughnut'>>({ labels: [], datasets: [] });

  lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', align: 'start', labels: { usePointStyle: true } },
    },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, grid: { color: '#e4ebe6' }, ticks: { callback: (v) => '$' + v } }
    }
  };

  doughnutChartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true } },
    }
  };

  readonly lineChartType = 'line' as const;
  readonly doughnutChartType = 'doughnut' as const;

  ngOnInit(): void {
    if (this.isDemo) {
      this.computeSummary(getDemoTransactions(new Date()));
      this.loading.set(false);
      return;
    }

    this.transactionService.getTransactions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: transactions => {
          this.computeSummary(transactions);
          this.loading.set(false);
        },
        error: () => {
          this.loadError.set(true);
          this.loading.set(false);
        }
      });
  }

  private computeSummary(transactions: Transaction[]): void {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const monthlyTxs = transactions.filter(t => {
      const date = t.date instanceof Timestamp ? t.date.toDate() : new Date(t.date as unknown as string);
      const txMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return txMonth === currentMonth;
    });

    const income = monthlyTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = monthlyTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const totalBalance = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
      - transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    this.monthlyIncome.set(income);
    this.monthlyExpenses.set(expenses);
    this.balance.set(totalBalance);
    this.savingsRate.set(income > 0 ? Math.round(((income - expenses) / income) * 100) : 0);
    this.recentTransactions.set(transactions.slice(0, 5));

    this.computeLineChart(transactions, now);
    this.computeDoughnutChart(monthlyTxs);
  }

  private computeLineChart(transactions: Transaction[], now: Date): void {
    const months: string[] = [];
    const incomeData: number[] = [];
    const expenseData: number[] = [];
    const transactionMonths = transactions.map(transaction => ({
      transaction,
      month: this.getMonthKey(transaction.date),
    }));
    let hasActivity = false;

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString('default', { month: 'short' });
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push(label);

      const monthTransactions = transactionMonths
        .filter(entry => entry.month === key)
        .map(entry => entry.transaction);
      hasActivity ||= monthTransactions.length > 0;
      const inc = monthTransactions
        .filter(t => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0);
      const exp = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0);

      incomeData.push(inc);
      expenseData.push(exp);
    }

    this.hasRecentActivity.set(hasActivity);
    this.lineChartData.set({
      labels: months,
      datasets: [
        { label: 'Income', data: incomeData, borderColor: '#216747', backgroundColor: 'rgba(33,103,71,.12)', fill: true, tension: .32 },
        { label: 'Expenses', data: expenseData, borderColor: '#a23842', backgroundColor: 'rgba(162,56,66,.08)', fill: true, tension: .32 }
      ]
    });
  }

  private computeDoughnutChart(transactions: Transaction[]): void {
    const expenses = transactions.filter(t => t.type === 'expense');
    const categoryMap = new Map<string, number>();
    expenses.forEach(t => {
      categoryMap.set(t.category, (categoryMap.get(t.category) ?? 0) + t.amount);
    });

    const labels = Array.from(categoryMap.keys());
    const data = Array.from(categoryMap.values());
    const colors = ['#216747', '#9b5b29', '#568998', '#795b90', '#83ac78', '#bb7a88', '#406779', '#a38455'];

    this.doughnutChartData.set({
      labels,
      datasets: [{
        data,
        backgroundColor: labels.map((_, index) => colors[index % colors.length]),
        hoverOffset: 8
      }]
    });
  }

  private getMonthKey(date: Timestamp | Date): string {
    const d = date instanceof Timestamp ? date.toDate() : new Date(date as unknown as string);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  formatDate(date: Timestamp | Date): string {
    const d = date instanceof Timestamp ? date.toDate() : new Date(date as unknown as string);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  getCurrentMonthName(): string {
    return new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
  }
}
