import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { MongoClient, type Collection } from "mongodb";
import type { Expense, GroupState, Member } from "../shared/types.js";

/**
 * Storage layer.
 * - If MONGODB_URI is set (production / Render), data lives in MongoDB Atlas.
 * - Otherwise it falls back to data/store.json so `npm run dev` works with no setup.
 */
export interface Store {
  kind: "mongodb" | "file";
  getState(): Promise<GroupState>;
  addMember(member: Member): Promise<void>;
  addExpense(expense: Expense): Promise<void>;
  deleteExpense(id: string): Promise<boolean>;
  reset(): Promise<void>;
}

// ---------- MongoDB Atlas ----------
type MemberDoc = Member & { nameKey: string };

async function createMongoStore(uri: string): Promise<Store> {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "spliteasy");
  const members: Collection<MemberDoc> = db.collection("members");
  const expenses: Collection<Expense> = db.collection("expenses");
  // Unique, case-insensitive member names enforced by the database itself.
  await members.createIndex({ nameKey: 1 }, { unique: true });
  await expenses.createIndex({ createdAt: 1 });

  return {
    kind: "mongodb",
    async getState() {
      const [memberDocs, expenseDocs] = await Promise.all([
        members.find({}, { projection: { _id: 0, nameKey: 0 } }).sort({ _id: 1 }).toArray(),
        expenses.find({}, { projection: { _id: 0 } }).sort({ _id: 1 }).toArray(),
      ]);
      return { members: memberDocs as Member[], expenses: expenseDocs as Expense[] };
    },
    async addMember(member) {
      await members.insertOne({ ...member, nameKey: member.name.toLowerCase() });
    },
    async addExpense(expense) {
      await expenses.insertOne({ ...expense });
    },
    async deleteExpense(id) {
      const result = await expenses.deleteOne({ id });
      return result.deletedCount > 0;
    },
    async reset() {
      await Promise.all([members.deleteMany({}), expenses.deleteMany({})]);
    },
  };
}

// ---------- Local JSON file (development) ----------
function createFileStore(): Store {
  const file = path.join(process.cwd(), "data", "store.json");
  const read = (): GroupState =>
    existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as GroupState) : { members: [], expenses: [] };
  const write = (state: GroupState) => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(state, null, 2) + "\n", "utf8");
  };

  return {
    kind: "file",
    async getState() {
      return read();
    },
    async addMember(member) {
      const state = read();
      state.members.push(member);
      write(state);
    },
    async addExpense(expense) {
      const state = read();
      state.expenses.push(expense);
      write(state);
    },
    async deleteExpense(id) {
      const state = read();
      const remaining = state.expenses.filter((expense) => expense.id !== id);
      if (remaining.length === state.expenses.length) return false;
      state.expenses = remaining;
      write(state);
      return true;
    },
    async reset() {
      write({ members: [], expenses: [] });
    },
  };
}

export async function createStore(): Promise<Store> {
  const uri = process.env.MONGODB_URI;
  return uri ? createMongoStore(uri) : createFileStore();
}
