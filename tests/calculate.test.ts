import test from "node:test";
import assert from "node:assert/strict";
import { calculateDashboard } from "../src/server/calculate.ts";
import type { GroupState } from "../src/shared/types.ts";

const members = [
  { id: "s", name: "Srikar" },
  { id: "p", name: "Priya" },
  { id: "a", name: "Aman" },
];

test("two shared bills produce the correct balances and payments", () => {
  const state: GroupState = {
    members,
    expenses: [
      { id: "1", title: "Dinner", amountCents: 90000, paidBy: "s", participantIds: ["s", "p", "a"], createdAt: "2026-01-01" },
      { id: "2", title: "Snacks", amountCents: 30000, paidBy: "p", participantIds: ["s", "p", "a"], createdAt: "2026-01-01" },
    ],
  };
  const result = calculateDashboard(state);
  assert.deepEqual(result.balances.map((item) => item.balanceCents), [50000, -10000, -40000]);
  assert.deepEqual(result.settlements, [
    { from: "p", to: "s", amountCents: 10000 },
    { from: "a", to: "s", amountCents: 40000 },
  ]);
});

test("uneven paisa split still balances to exactly zero", () => {
  const result = calculateDashboard({
    members,
    expenses: [{ id: "1", title: "Tea", amountCents: 100, paidBy: "s", participantIds: ["s", "p", "a"], createdAt: "2026-01-01" }],
  });
  assert.deepEqual(result.balances.map((item) => item.balanceCents), [66, -33, -33]);
  assert.equal(result.balances.reduce((sum, item) => sum + item.balanceCents, 0), 0);
  assert.equal(result.settlements.reduce((sum, item) => sum + item.amountCents, 0), 66);
});

test("only selected people share a bill", () => {
  const result = calculateDashboard({
    members,
    expenses: [{ id: "1", title: "Cab", amountCents: 501, paidBy: "p", participantIds: ["p", "a"], createdAt: "2026-01-01" }],
  });
  assert.deepEqual(result.balances.map((item) => item.balanceCents), [0, 250, -250]);
  assert.deepEqual(result.settlements, [{ from: "a", to: "p", amountCents: 250 }]);
});
