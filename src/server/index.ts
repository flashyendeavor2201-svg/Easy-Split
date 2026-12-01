import { randomUUID } from "node:crypto";
import path from "node:path";
import cors from "cors";
import express, { type ErrorRequestHandler, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { calculateDashboard } from "./calculate.js";
import { createStore } from "./store.js";

const store = await createStore();

const app = express();
app.disable("x-powered-by");

// Allow the deployed frontend (e.g. https://your-app.vercel.app) to call this API.
// FRONTEND_URL can hold several comma-separated origins. Unset = allow any origin (local dev).
const allowedOrigins = (process.env.FRONTEND_URL ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins.length > 0 ? allowedOrigins : true }));
app.use(express.json({ limit: "16kb" }));

// Express 5 forwards rejected promises to the error handler, but we wrap anyway for clarity.
const route = (handler: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };

function parseAmount(value: unknown): number | null {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(value)) {
    return null;
  }
  const [rupees, paisa = ""] = value.split(".");
  const amountCents = Number(rupees) * 100 + Number(paisa.padEnd(2, "0"));
  return amountCents > 0 ? amountCents : null;
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", storage: store.kind });
});

app.get("/", (_req, res, next) => {
  // Friendly landing text when the API is deployed on its own (Render).
  if (process.env.SERVE_CLIENT === "true") return next();
  res.json({ name: "SplitEasy API", status: "ok", docs: "/api/state" });
});

app.get("/api/state", route(async (_req, res) => {
  res.json(calculateDashboard(await store.getState()));
}));

app.post("/api/members", route(async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (name.length < 1 || name.length > 30) {
    res.status(400).json({ error: "Enter a name of up to 30 characters." });
    return;
  }
  const state = await store.getState();
  if (state.members.some((member) => member.name.toLowerCase() === name.toLowerCase())) {
    res.status(400).json({ error: "That member is already in the group." });
    return;
  }
  try {
    await store.addMember({ id: randomUUID(), name });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      res.status(400).json({ error: "That member is already in the group." });
      return;
    }
    throw error;
  }
  res.status(201).json(calculateDashboard(await store.getState()));
}));

app.post("/api/expenses", route(async (req, res) => {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const amountCents = parseAmount(req.body?.amount);
  const paidBy: unknown = req.body?.paidBy;
  const participantIds: unknown = req.body?.participantIds;
  const state = await store.getState();
  const memberIds = new Set(state.members.map((member) => member.id));

  if (title.length < 1 || title.length > 60) {
    res.status(400).json({ error: "Enter a description of up to 60 characters." });
    return;
  }
  if (amountCents === null) {
    res.status(400).json({ error: "Enter an amount above ₹0, with at most two decimal places." });
    return;
  }
  if (typeof paidBy !== "string" || !memberIds.has(paidBy)) {
    res.status(400).json({ error: "Choose a valid person who paid." });
    return;
  }
  if (
    !Array.isArray(participantIds) ||
    participantIds.length === 0 ||
    participantIds.some((id: unknown) => typeof id !== "string" || !memberIds.has(id)) ||
    new Set(participantIds).size !== participantIds.length ||
    !participantIds.includes(paidBy)
  ) {
    res.status(400).json({ error: "Choose the people sharing this expense, including the payer." });
    return;
  }

  await store.addExpense({
    id: randomUUID(),
    title,
    amountCents,
    paidBy,
    participantIds: participantIds as string[],
    createdAt: new Date().toISOString(),
  });
  res.status(201).json(calculateDashboard(await store.getState()));
}));

app.delete("/api/expenses/:id", route(async (req, res) => {
  const id = String(req.params.id);
  if (!(await store.deleteExpense(id))) {
    res.status(404).json({ error: "Expense not found." });
    return;
  }
  res.json(calculateDashboard(await store.getState()));
}));

app.delete("/api/data", route(async (_req, res) => {
  await store.reset();
  res.json(calculateDashboard(await store.getState()));
}));

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// After `npm run build`, `SERVE_CLIENT=true npm start` also serves the React app at http://localhost:3001.
if (process.env.SERVE_CLIENT === "true") {
  app.use(express.static(path.join(process.cwd(), "dist", "client")));
}

const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: "The request must contain valid JSON." });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Something went wrong on the server." });
};
app.use(errorHandler);

// Render injects PORT and needs the server to listen on all interfaces.
const port = Number(process.env.PORT) || 3001;
app.listen(port, "0.0.0.0", () => {
  console.log(`SplitEasy server running on port ${port} (storage: ${store.kind})`);
});
