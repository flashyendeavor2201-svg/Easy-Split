# SplitEasy — Expense Sharing Calculator

> **Deploying?** See [DEPLOY.md](DEPLOY.md) (Vercel frontend, Render backend, MongoDB Atlas database).

An AWT mini project made with **React + TypeScript** on the frontend and **Node.js + Express + TypeScript** on the backend. It is meant for one small group using one computer. Locally it needs no login or database setup (it uses a JSON file); in production it stores data in MongoDB Atlas.

## 1. What is an expense split calculator?

Suppose three friends go out. Srikar pays ₹900 for dinner, but all three shared it. Each person's share is ₹300. Srikar has already paid ₹900, so Priya and Aman each owe him ₹300. If Priya later pays ₹300 for snacks shared by all three, the app combines both bills instead of asking everyone to settle each bill separately.

This app lets you add people, enter a bill, select the payer and the people who shared it, and see the final payments.

## 2. What this version includes

- Add members. Names must be unique in the group.
- Add expenses with a description, rupee amount, payer, and selected participants.
- Split every expense equally between its selected participants.
- Show each person's balance and a simple list of payments to settle the group.
- Show expense history and delete an incorrect expense.
- Reset the entire group after confirmation.
- Save data in `data/store.json` on the backend so it survives a server restart.

**Scope:** One local group, Indian rupees, equal splits, no accounts or online sharing. The payer must be one of the participants. The app does not record actual payments; its settlement list is a recommendation based on recorded expenses. Do not enter real private financial details in a shared computer demo.

## 3. Install and run

Install [Node.js](https://nodejs.org/) **20.19+ or 22.12+**. A recent Node.js 24 version also works. Then extract this folder and open a terminal in the `split-easy` directory (the directory containing `package.json`).

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Keep the terminal open. The Vite frontend runs on port 5173 and sends `/api` requests to the Express backend on port 3001.

On Windows, an easy way to open a terminal in the right folder is to open `split-easy` in File Explorer, click the address bar, type `powershell`, and press Enter. Then run the two commands above. To stop the app, press **Ctrl+C** in the terminal.

If a port is already in use, close the program using that port and run `npm run dev` again. Do not double-click `index.html`; it needs the development server and API.

### Build and run the finished version

```bash
npm run build
npm start
```

Then open **http://localhost:3001**. Express serves the built React files and the API from one port. Stop the dev command before starting this version so the API port is free.

### Run the calculation checks

```bash
npm test
```

## 4. Try this exact demo

1. Add `Srikar`, `Priya`, and `Aman` in that order.
2. Add `Dinner`: amount `900`, paid by **Srikar**, split between **all three**.
3. Add `Snacks`: amount `300`, paid by **Priya**, split between **all three**.
4. See the balances: Srikar **gets ₹500**, Priya **owes ₹100**, and Aman **owes ₹400**.
5. See the settlements: **Priya → Srikar ₹100** and **Aman → Srikar ₹400**.
6. Delete `Snacks` and see the balances update. Use **Reset group** when you want to start over.

**Why?** Each person used ₹300 of dinner and ₹100 of snacks, so each person's total share is ₹400. Srikar paid ₹900 and should get ₹500 back. Priya paid ₹300 and still owes ₹100. Aman paid nothing and owes ₹400.

## 5. How the code works

| File | Job |
| --- | --- |
| `src/client/App.tsx` | React forms, expense history, balances, settlement display |
| `src/client/api.ts` | Sends `fetch` requests and shows API errors |
| `src/client/style.css` | Responsive layout and colors |
| `src/server/index.ts` | Express routes, input validation, and saving changes |
| `src/server/calculate.ts` | Equal splitting, balances, and settlement logic |
| `src/server/store.ts` | Reads and writes the local JSON data file |
| `src/shared/types.ts` | TypeScript shapes used by both sides |
| `tests/calculate.test.ts` | Checks normal splits, uneven paisa, and selected participants |

Flow: React submits a bill to `POST /api/expenses`. Express validates it, saves it, calls `calculateDashboard`, and returns the updated result. React redraws the page from that result. A refresh calls `GET /api/state` and reads the saved data.

### Calculation in plain words

For each expense:

1. Add the full amount to the payer's balance, because they paid it.
2. Divide the amount by the number of selected participants and subtract one share from each participant.
3. A positive final balance means *gets money*; a negative balance means *owes money*.
4. Match someone who owes with someone who should receive, paying the smaller remaining amount; repeat until all balances are zero.

The backend stores money in **integer paisa**, not floating-point rupees. If ₹1.00 is divided among three people, the first selected participant owes 34 paisa and the other two owe 33 paisa each. This keeps the bill total exact. The participant order shown on the page is used to assign any extra paisa.

### API routes

| Method and path | Purpose | Request body example |
| --- | --- | --- |
| `GET /api/state` | Get members, expenses, balances, settlements | None |
| `POST /api/members` | Add a member | `{"name":"Srikar"}` |
| `POST /api/expenses` | Add an expense | `{"title":"Dinner","amount":"900.00","paidBy":"member-id","participantIds":["member-id"]}` |
| `DELETE /api/expenses/:id` | Delete an expense | None |
| `DELETE /api/data` | Reset all group data | None |

Use the IDs returned by `GET /api/state` for `paidBy` and `participantIds`. Invalid input returns JSON with an `error` message and an HTTP error status. The browser UI handles the IDs for you.

## 6. A short viva explanation

> “SplitEasy is a small full-stack expense sharing app. The React frontend collects member and bill details. It sends requests to an Express API. The Express server validates them and saves the group in a JSON file. The calculation uses integer paisa to avoid rounding errors. For every bill, I credit the payer and debit the people who shared it. The final positive and negative balances produce the settlement suggestions. TypeScript defines the data structures on both frontend and backend.”

Questions you might get:

- **Why React?** It updates the visible lists and balances when API data changes without reloading the whole page.
- **Why Express?** It receives requests, validates entries, stores data, and performs the split calculation.
- **Why TypeScript?** Shared types describe members, expenses, balances, and API responses and help catch mismatches while coding.
- **Why not divide with ordinary decimal money?** Floating-point values can create tiny rounding errors. Integer paisa keeps every amount exact.
- **What if the amount does not divide evenly?** Extra paisa goes to the first selected people, one paisa each.
- **What is a limitation?** It is one local group with equal splits. A future version could add separate groups, accounts, custom shares, and a database.

## 7. Make a small personal edit

Change the example placeholder `e.g. Dinner` in `src/client/App.tsx` to an expense you actually use, such as `e.g. Auto fare`. Change a color in `src/client/style.css`, run the app again, and explain the change in your own words. The core math is in `src/server/calculate.ts`; if you change it, run `npm test` and update the checks.

See `CHANGES.md` for the starting file-by-file change record. For each later change, write **file → what changed → why → how tested** there. This makes the project easier to understand and maintain.
