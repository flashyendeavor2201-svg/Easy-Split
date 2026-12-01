import { useEffect, useState, type FormEvent } from "react";
import { request } from "./api";
import type { Dashboard } from "../shared/types";

const money = (cents: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(cents / 100);

export default function App() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [memberName, setMemberName] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function showDashboard(next: Dashboard) {
    setDashboard(next);
    setPaidBy((current) =>
      next.members.some((member) => member.id === current) ? current : (next.members[0]?.id ?? ""),
    );
    setSelectedIds((current) =>
      current.length === 0
        ? next.members.map((member) => member.id)
        : current.filter((id) => next.members.some((member) => member.id === id)),
    );
  }

  async function load() {
    try {
      setError("");
      showDashboard(await request("/state"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the group.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function change(action: () => Promise<Dashboard>, success: string, after?: (next: Dashboard) => void) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const next = await action();
      showDashboard(next);
      after?.(next);
      setMessage(success);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void change(
      () => request("/members", { method: "POST", body: JSON.stringify({ name: memberName }) }),
      "Member added.",
      (next) => {
        setMemberName("");
        const newId = next.members.at(-1)?.id;
        if (newId) setSelectedIds((current) => [...new Set([...current, newId])]);
      },
    );
  }

  function addExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const participantIds = members.filter((member) => selectedIds.includes(member.id)).map((member) => member.id);
    void change(
      () => request("/expenses", {
        method: "POST",
        body: JSON.stringify({ title, amount, paidBy, participantIds }),
      }),
      "Expense added. Balances updated.",
      () => { setTitle(""); setAmount(""); },
    );
  }

  function removeExpense(id: string, expenseTitle: string) {
    if (!window.confirm(`Delete “${expenseTitle}”?`)) return;
    void change(() => request(`/expenses/${id}`, { method: "DELETE" }), "Expense deleted.");
  }

  function resetGroup() {
    if (!window.confirm("Delete all members and expenses? This cannot be undone.")) return;
    void change(() => request("/data", { method: "DELETE" }), "Group reset.");
  }

  const members = dashboard?.members ?? [];
  const expenses = dashboard?.expenses ?? [];
  const totalCents = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? "Unknown member";

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">S</span><span>SplitEasy</span></div>
        <span className="tag">AWT mini project</span>
      </header>

      <main className="container">
        <section className="intro">
          <p className="eyebrow">GROUP EXPENSE CALCULATOR</p>
          <h1>Split fairly. Settle simply.</h1>
          <p>Add your group, record shared bills, and see who should pay whom.</p>
        </section>

        {error && <div className="notice error" role="alert">{error}</div>}
        {message && <div className="notice success" role="status">{message}</div>}

        {!dashboard ? (
          <div className="card loading">
            <p>{error ? "The server may still be starting (free hosting sleeps when idle — this can take up to a minute)." : "Loading your group…"}</p>
            {error && <button type="button" className="secondary" onClick={() => void load()}>Try again</button>}
          </div>
        ) : (
          <>
            <div className="stats" aria-label="Group overview">
              <div className="stat"><span>Members</span><strong>{members.length}</strong></div>
              <div className="stat"><span>Expenses</span><strong>{expenses.length}</strong></div>
              <div className="stat"><span>Total recorded</span><strong>{money(totalCents)}</strong></div>
            </div>

            <div className="workspace">
              <div className="input-column">
                <section className="card">
                  <div className="section-title"><span className="step">1</span><div><h2>Add members</h2><p>Who is sharing expenses?</p></div></div>
                  <form onSubmit={addMember} className="member-form">
                    <label className="sr-only" htmlFor="member-name">Member name</label>
                    <input id="member-name" value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder="e.g. Srikar" maxLength={30} required />
                    <button disabled={busy} type="submit">Add</button>
                  </form>
                  <div className="member-list">
                    {members.length === 0 ? <p className="empty-small">Start by adding at least two people.</p> :
                      members.map((member) => <span className="member-chip" key={member.id}>{member.name}</span>)}
                  </div>
                </section>

                <section className="card">
                  <div className="section-title"><span className="step">2</span><div><h2>Add an expense</h2><p>Record one shared bill at a time.</p></div></div>
                  <form onSubmit={addExpense} className="expense-form">
                    <label htmlFor="expense-title">What was it for?</label>
                    <input id="expense-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Dinner" maxLength={60} required />
                    <div className="two-fields">
                      <div><label htmlFor="amount">Amount (₹)</label><input id="amount" type="number" min="0.01" max="999999.99" step="0.01" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="900.00" required /></div>
                      <div><label htmlFor="payer">Paid by</label><select id="payer" value={paidBy} onChange={(event) => { const id = event.target.value; setPaidBy(id); setSelectedIds((current) => [...new Set([...current, id])]); }} required><option value="" disabled>Choose member</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></div>
                    </div>
                    <div className="participants-heading"><span>Split between</span><button type="button" className="text-button" disabled={busy || members.length === 0} onClick={() => setSelectedIds(members.map((member) => member.id))}>Select all</button></div>
                    <div className="checkbox-grid">
                      {members.map((member) => <label className="check-option" key={member.id}><input type="checkbox" checked={selectedIds.includes(member.id)} disabled={busy || member.id === paidBy} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, member.id] : current.filter((id) => id !== member.id))} />{member.name}</label>)}
                    </div>
                    <p className="hint">The payer is included. The amount is split equally among checked people.</p>
                    <button type="submit" className="full-button" disabled={busy || members.length < 2}>{busy ? "Saving…" : "Add expense"}</button>
                    {members.length < 2 && <p className="hint">Add at least two members to begin.</p>}
                  </form>
                </section>
              </div>

              <div className="results-column">
                <section className="card">
                  <div className="section-title"><span className="step">3</span><div><h2>Balances</h2><p>Positive means they should receive money.</p></div></div>
                  {expenses.length === 0 ? <p className="empty">Balances appear after your first expense.</p> :
                    <div className="balance-list">{dashboard.balances.map(({ memberId, balanceCents }) => <div className="balance-row" key={memberId}><span>{nameOf(memberId)}</span><span className={balanceCents > 0 ? "receives" : balanceCents < 0 ? "owes" : "neutral"}>{balanceCents > 0 ? `Gets ${money(balanceCents)}` : balanceCents < 0 ? `Owes ${money(-balanceCents)}` : "Settled"}</span></div>)}</div>}
                </section>
                <section className="card settlement-card">
                  <h2>Who pays whom?</h2>
                  <p className="subheading">Follow these payments to settle the group.</p>
                  {dashboard.settlements.length === 0 ? <p className="empty">No payments needed yet.</p> :
                    <ol className="settlement-list">{dashboard.settlements.map((item, index) => <li key={`${item.from}-${item.to}-${index}`}><div className="payment"><span><strong>{nameOf(item.from)}</strong><span className="arrow" aria-label="pays"> → </span><strong>{nameOf(item.to)}</strong></span><b>{money(item.amountCents)}</b></div></li>)}</ol>}
                </section>
                <aside className="tip"><strong>How is it calculated?</strong><p>Each payer gets credit for the bill. Each selected person owes their equal share. We then match people who owe with people who should receive.</p></aside>
              </div>
            </div>

            <section className="card history">
              <div className="history-heading"><div><h2>Expense history</h2><p>Remove a mistake and balances recalculate automatically.</p></div>{(members.length > 0 || expenses.length > 0) && <button type="button" className="danger-link" disabled={busy} onClick={resetGroup}>Reset group</button>}</div>
              {expenses.length === 0 ? <p className="empty">No expenses recorded yet.</p> :
                <ul className="history-list">{[...expenses].reverse().map((expense) => <li key={expense.id}><div><strong>{expense.title}</strong><p>Paid by {nameOf(expense.paidBy)} · Shared by {expense.participantIds.map(nameOf).join(", ")}</p><small>{new Date(expense.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</small></div><div className="history-actions"><strong>{money(expense.amountCents)}</strong><button type="button" disabled={busy} onClick={() => removeExpense(expense.id, expense.title)} aria-label={`Delete ${expense.title}`}>Delete</button></div></li>)}</ul>}
            </section>
          </>
        )}
      </main>
      <footer>SplitEasy · Built with React, Express, TypeScript and MongoDB.</footer>
    </div>
  );
}
