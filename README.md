# FinTrack

FinTrack is a personal finance tracker built with Angular and Firebase. Its dashboard brings together your balance, monthly cash flow, category spending and recent activity.

![FinTrack demo showing account balances, income and expense charts, and sample transactions](docs/dashboard.png)

## Explore the app

Open **Explore the dashboard demo** on the sign-in page, or go to `/demo`. The demo uses a read-only set of sample transactions and runs without a Firebase account.

- **Dashboard** shows balances, savings rate and six months of income and expenses.
- **Transactions** supports adding, editing, deleting, sorting, and filtering by description, category or type.
- **Budgets** tracks monthly spending against category limits.
- **Reports** shows monthly summaries and category trends.

## Run locally

Use Node.js 22 and npm. Run the following commands from the project directory.

```sh
npm ci --legacy-peer-deps
npm start
```

Open [localhost:4200](http://localhost:4200) or go directly to the [dashboard demo](http://localhost:4200/demo).

To use the signed-in features with your own Firebase project, enable email/password and Google sign-in in Firebase Authentication, configure Firestore with rules that restrict each user to their own documents, and set your client configuration in `src/environments/environment.ts`. Production builds use `src/environments/environment.prod.ts`.

Run `npm run build` to create a production build in `dist/finance-tracker/browser`.

## Built with

Angular 19, Angular Material, Firebase Authentication, Cloud Firestore, Chart.js, and SCSS.
