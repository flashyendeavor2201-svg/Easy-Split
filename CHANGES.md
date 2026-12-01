# Change record

## Version 1.0 — initial project

| File(s) | What was added | Why |
| --- | --- | --- |
| `package.json`, `vite.config.ts`, `tsconfig.*.json` | One install command, React dev server, Express dev server, TypeScript builds, and a Vite API proxy | Meet the required stack and keep startup simple |
| `src/shared/types.ts` | Member, expense, balance, and dashboard types | Keep frontend and backend in agreement |
| `src/server/index.ts` | API routes and validation for names, amounts, payer, and participants | Reject invalid entries before storing them |
| `src/server/store.ts` | Local JSON read/write | Preserve the demo after restarts without a database |
| `src/server/calculate.ts` | Equal split in integer paisa and debtor-to-creditor settlement | Make the math exact and easy to explain |
| `src/client/App.tsx`, `src/client/api.ts` | Forms, API calls, balances, settlements, history, delete and reset | Provide the complete usable workflow |
| `src/client/style.css`, `src/client/index.html`, `src/client/main.tsx` | Simple responsive page | Make the workflow clear on a laptop and phone |
| `tests/calculate.test.ts` | Three calculation examples | Check common, uneven, and selected-person splits |
| `README.md` | Setup, example, API map, explanation, viva notes | Help you run and explain your own project |

## Final verification edit

| File | What changed | Why | Checked with |
| --- | --- | --- | --- |
| `src/client/api.ts` | Added clear messages if the API cannot be reached or returns a non-JSON error | Make a startup problem understandable from the page | TypeScript build |
| `package.json` | Matched the Node engine range to Vite's supported Node versions | Avoid suggesting an unsupported Node 21 installation | Dependency install and build |

## Version 1.1 — deployment (Vercel + Render + MongoDB Atlas)

| File | What changed | Why | Checked with |
| --- | --- | --- | --- |
| `src/server/store.ts` | Async store with MongoDB Atlas (`members`, `expenses` collections, unique name index); JSON file kept as fallback when `MONGODB_URI` is unset | Hosted databases are required; local dev stays zero-setup | Typecheck; file mode via API calls (Mongo mode needs a real Atlas URI) |
| `src/server/index.ts` | Uses the async store, CORS via `FRONTEND_URL`, `/api/health`, listens on `0.0.0.0`, static files only when `SERVE_CLIENT=true` | Render needs a public port; Vercel frontend calls the API cross-origin | `curl` on every route, CORS allow/deny |
| `src/client/api.ts`, `App.tsx` | `VITE_API_URL` base URL; clearer "server waking up" messages; footer text | Frontend and backend are hosted separately; free Render sleeps | Build, UI |
| `package.json` | Added `mongodb`, `cors`; scripts `build:server`, `build:client`, `start:local` | Separate builds for Render and Vercel | `npm run build`, `npm test` |
| `vercel.json`, `render.yaml`, `.env.example`, `DEPLOY.md`, `.gitignore` | Deployment configs and guide; `.env` ignored | Repeatable deployment, no secrets in Git | Read-through |

## Your next change

When you edit code, add a note here with the exact file, the old and new behavior, the reason, and the command or browser steps you used to check it.
