// These shapes are used by both the React app and the Express API.
export interface Member {
  id: string;
  name: string;
}

export interface Expense {
  id: string;
  title: string;
  amountCents: number;
  paidBy: string;
  participantIds: string[];
  createdAt: string;
}

export interface GroupState {
  members: Member[];
  expenses: Expense[];
}

export interface Balance {
  memberId: string;
  balanceCents: number; // Positive: should receive money. Negative: owes money.
}

export interface Settlement {
  from: string;
  to: string;
  amountCents: number;
}

export interface Dashboard extends GroupState {
  balances: Balance[];
  settlements: Settlement[];
}
