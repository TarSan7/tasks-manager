import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, type WishItem, type WishList } from '../api'
import { formatMoney } from '../dates'

const blankItem = (): WishItem => ({
  title: '',
  url: null,
  price: null,
  currency: 'EUR',
  priority: 'medium',
  purchased: false,
  note: '',
})

export function WishlistsView() {
  const [lists, setLists] = useState<WishList[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [item, setItem] = useState<WishItem>(blankItem)

  const load = useCallback(async () => {
    const data = await api.wishlists.list()
    setLists(data)
    setActiveId((cur) => (cur && data.some((l) => l.id === cur) ? cur : (data[0]?.id ?? null)))
  }, [])

  useEffect(() => {
    load().catch(console.error)
  }, [load])

  const active = lists.find((l) => l.id === activeId)
  const replace = (wl: WishList) => setLists((ls) => ls.map((l) => (l.id === wl.id ? wl : l)))

  const [newName, setNewName] = useState('')
  const createList = async (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    const wl = await api.wishlists.create({ name: newName.trim() })
    setNewName('')
    await load()
    setActiveId(wl.id)
  }

  const deleteList = async () => {
    if (!active || !confirm(`Delete "${active.name}"?`)) return
    await api.wishlists.remove(active.id)
    await load()
  }

  const addItem = async (e: FormEvent) => {
    e.preventDefault()
    if (!active) return
    replace(await api.wishlists.addItem(active.id, { ...item, title: item.title.trim(), url: item.url || null }))
    setItem(blankItem())
  }

  const togglePurchased = async (it: Required<WishItem>) => {
    if (!active) return
    replace(await api.wishlists.updateItem(active.id, it.id, { ...it, purchased: !it.purchased }))
  }

  const removeItem = async (it: Required<WishItem>) => {
    if (!active) return
    replace(await api.wishlists.removeItem(active.id, it.id))
  }

  const remaining = active?.items.filter((i) => !i.purchased && i.price) ?? []
  const remainingTotal = remaining.reduce((s, i) => s + (i.price ?? 0), 0)

  return (
    <div className="page wish-page">
      <aside className="panel">
        <h3 className="label">Wish lists</h3>
        <form className="new-list" onSubmit={createList}>
          <input placeholder="New list…" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn" disabled={!newName.trim()}>
            +
          </button>
        </form>
        <ul className="list-nav">
          {lists.map((l) => (
            <li key={l.id}>
              <button className={l.id === activeId ? 'active' : ''} onClick={() => setActiveId(l.id)}>
                {l.name}
                <span className="muted small">{l.items.length}</span>
              </button>
            </li>
          ))}
        </ul>
        {lists.length === 0 && <p className="muted small">Create your first list above</p>}
      </aside>

      {active && (
        <section className="wish-main">
          <header className="page-header">
            <h1>{active.name}</h1>
            <button className="btn danger" onClick={deleteList}>
              Delete list
            </button>
          </header>
          {remaining.length > 0 && (
            <p className="muted">
              Still to get: {remaining.length} items · {formatMoney(remainingTotal, remaining[0].currency)}
            </p>
          )}

          <form className="card inline-form" onSubmit={addItem}>
            <input required placeholder="Wish…" value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
            <input placeholder="Link (optional)" value={item.url ?? ''} onChange={(e) => setItem({ ...item, url: e.target.value })} />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Price"
              value={item.price ?? ''}
              onChange={(e) => setItem({ ...item, price: e.target.value ? Number(e.target.value) : null })}
            />
            <select value={item.priority} onChange={(e) => setItem({ ...item, priority: e.target.value as WishItem['priority'] })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <button className="btn primary">Add</button>
          </form>

          <ul className="wish-items">
            {active.items.map((it) => (
              <li key={it.id} className={`prio-${it.priority} ${it.purchased ? 'purchased' : ''}`}>
                <input type="checkbox" checked={it.purchased} onChange={() => togglePurchased(it)} title="Got it" />
                <span className="grow">
                  {it.url ? (
                    <a href={it.url} target="_blank" rel="noreferrer">
                      {it.title}
                    </a>
                  ) : (
                    it.title
                  )}
                </span>
                {it.price != null && <span className="muted">{formatMoney(it.price, it.currency)}</span>}
                <button className="icon-btn" title="Remove" onClick={() => removeItem(it)}>
                  🗑
                </button>
              </li>
            ))}
            {active.items.length === 0 && <li className="muted small">No wishes yet</li>}
          </ul>
        </section>
      )}
    </div>
  )
}
