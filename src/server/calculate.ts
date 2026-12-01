import type { Dashboard, GroupState, Settlement } from "../shared/types.js";

export function calculateDashboard(state: GroupState): Dashboard {
  const totals = new Map(state.members.map((member) => [member.id, 0]));

  for (const expense of state.expenses) {
    totals.set(expense.paidBy, (totals.get(expense.paidBy) ?? 0) + expense.amountCents);

    const each = Math.floor(expense.amountCents / expense.participantIds.length);
    const leftover = expense.amountCents % expense.participantIds.length;

    expense.participantIds.forEach((id, index) => {
      // The first few participants pay one extra paisa when division is uneven.
      const share = each + (index < leftover ? 1 : 0);
      totals.set(id, (totals.get(id) ?? 0) - share);
    });
  }

  const balances = state.members.map((member) => ({
    memberId: member.id,
    balanceCents: totals.get(member.id) ?? 0,
  }));

  const debtors = balances
    .filter((balance) => balance.balanceCents < 0)
    .map((balance) => ({ id: balance.memberId, left: -balance.balanceCents }));
  const creditors = balances
    .filter((balance) => balance.balanceCents > 0)
    .map((balance) => ({ id: balance.memberId, left: balance.balanceCents }));

  const settlements: Settlement[] = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const amountCents = Math.min(debtors[d].left, creditors[c].left);
    settlements.push({ from: debtors[d].id, to: creditors[c].id, amountCents });
    debtors[d].left -= amountCents;
    creditors[c].left -= amountCents;
    if (debtors[d].left === 0) d++;
    if (creditors[c].left === 0) c++;
  }

  return { ...state, balances, settlements };
}
