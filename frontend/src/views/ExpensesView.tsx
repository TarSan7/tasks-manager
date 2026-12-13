import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { api, type CategoryTotal, type Expense, type ExpenseInput } from '../api'
import { formatMoney, monthRange, toDateInput } from '../dates'

const CATEGORIES = ['Food', 'Housing', 'Transport', 'Health', 'Shopping', 'Fun', 'Travel', 'Bills', 'Other']
const PALETTE = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6']

/** Stable accent colour per category name */
const catColor = (name: string) => {
  const i = CATEGORIES.indexOf(name)
  const n = i >= 0 ? i : [...name].reduce((a, c) => a + c.charCodeAt(0), 0)
  return `var(${PALETTE[n % PALETTE.length]})`
}

const blank = (): ExpenseInput => ({
  title: '',
  amount: 0,
  currency: 'EUR',
  category: 'Food',
  date: toDateInput(new Date()),
  note: '',
})

export function ExpensesView() {
  const [month, setMonth] = useState(() => toDateInput(new Date()).slice(0, 7))
  const [items, setItems] = useState<Expense[]>([])
  const [summary, setSummary] = useState<CategoryTotal[]>([])
  const [form, setForm] = useState<ExpenseInput>(blank)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { start, end } = monthRange(month)
    const [list, sum] = await Promise.all([api.expenses.list(start, end), api.expenses.summary(start, end)])
    setItems(list)
    setSummary(sum)
  }, [month])

  useEffect(() => {
    load().catch(console.error)
  }, [load])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.expenses.create({ ...form, title: form.title.trim(), currency: form.currency.toUpperCase() })
      setForm({ ...blank(), category: form.category, currency: form.currency, date: form.date })
      await load()
    } catch (err) {
      setError(String(err))
    }
  }

  const remove = async (id: string) => {
    await api.expenses.remove(id)
    await load()
  }

  // Totals per currency (don't add up different currencies)
  const totals = summary.reduce<Record<string, number>>((acc, r) => {
    acc[r.currency] = (acc[r.currency] ?? 0) + r.total
    return acc
  }, {})
  const max = Math.max(1, ...summary.map((r) => r.total))

  return (
    <div className="page">
      <header className="page-header">
        <h1>Expenses</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </header>

      <div className="cards">
        {Object.entries(totals).map(([cur, total]) => (
          <div className="card stat" key={cur}>
            <span className="label">Spent this month</span>
            <strong>{formatMoney(total, cur)}</strong>
          </div>
        ))}
        {summary.length === 0 && (
          <div className="card stat">
            <span className="label">Spent this month</span>
            <strong>—</strong>
          </div>
        )}
        <div className="card grow">
          <span className="label">By category</span>
          <ul className="bars">
            {summary.map((r) => (
              <li key={r.category + r.currency}>
                <span className="bar-label">{r.category}</span>
                <span className="bar">
                  <span style={{ width: `${(r.total / max) * 100}%`, background: catColor(r.category) }} />
                </span>
                <span className="bar-value">{formatMoney(r.total, r.currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <form className="card inline-form" onSubmit={add}>
        <input required placeholder="What for?" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input
          required
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Amount"
          value={form.amount || ''}
          onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
        />
        <input
          className="narrow"
          maxLength={3}
          value={form.currency}
          onChange={(e) => setForm({ ...form, currency: e.target.value })}
          aria-label="Currency"
        />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <button className="btn primary">Add</button>
        {error && <p className="error">{error}</p>}
      </form>

      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Title</th>
            <th>Category</th>
            <th className="num">Amount</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((x) => (
            <tr key={x.id}>
              <td>{new Date(`${x.date}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td>
              <td>{x.title}</td>
              <td>
                <span className="tag" style={{ '--tag': catColor(x.category) } as CSSProperties}>
                  {x.category}
                </span>
              </td>
              <td className="num">{formatMoney(x.amount, x.currency)}</td>
              <td className="num">
                <button className="icon-btn" title="Delete" onClick={() => remove(x.id)}>
                  🗑
                </button>
              </td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={5} className="muted center">
                No expenses this month
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
