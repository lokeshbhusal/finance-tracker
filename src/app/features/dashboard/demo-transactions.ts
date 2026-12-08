import { Timestamp } from '@angular/fire/firestore';
import { Transaction } from '../../core/models/transaction.model';

const entries: Pick<Transaction, 'type' | 'amount' | 'category' | 'description'>[] = [
  { type: 'income', amount: 3800, category: 'Salary', description: 'Monthly salary' },
  { type: 'expense', amount: 1450, category: 'Housing', description: 'Rent' },
  { type: 'expense', amount: 285, category: 'Food & Dining', description: 'Groceries' },
  { type: 'expense', amount: 112, category: 'Utilities', description: 'Internet and electricity' },
  { type: 'expense', amount: 89, category: 'Transportation', description: 'Public transport' },
  { type: 'expense', amount: 42, category: 'Subscriptions', description: 'Streaming and software' },
];

export function getDemoTransactions(now: Date): Transaction[] {
  return [0, 1, 2, 3, 4, 5].flatMap(month => entries.map((entry, index) => {
    const date = Timestamp.fromDate(new Date(
      now.getFullYear(), now.getMonth() - month, month === 0 ? Math.max(1, now.getDate() - index) : 21 - index
    ));
    const variation = (month * (index + 3) % 8) * 12;

    return {
      ...entry,
      id: `demo-${month}-${index}`,
      amount: entry.amount + variation,
      date,
      createdAt: date,
    };
  }));
}
