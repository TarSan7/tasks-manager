import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api, type PageSummary } from '../api'
import { usePages } from '../pagesContext'
import { ThemeToggle } from './ThemeToggle'

export function Sidebar() {
  const { pages, reload } = usePages()
  const navigate = useNavigate()

  const addPage = async (parent_id: string | null = null) => {
    const siblings = pages.filter((p) => p.parent_id === parent_id)
    const page = await api.pages.create({ parent_id, order: siblings.length })
    await reload()
    navigate(`/pages/${page.id}`)
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-name">tasks</span>
        <span className="brand-lines" aria-hidden>
          <i /> <i /> <i /> <i />
        </span>
      </div>
      <nav className="nav">
        <NavLink to="/calendar" className="c-calendar">
          <span className="nav-line" />
          Calendar
        </NavLink>
        <NavLink to="/expenses" className="c-expenses">
          <span className="nav-line" />
          Expenses
        </NavLink>
        <NavLink to="/wishlists" className="c-wishlists">
          <span className="nav-line" />
          Wish lists
        </NavLink>
      </nav>
      <div className="sidebar-section">
        <span>Pages</span>
        <button className="icon-btn" title="New page" aria-label="New page" onClick={() => addPage()}>
          +
        </button>
      </div>
      <PageTree pages={pages} parentId={null} onAdd={addPage} depth={0} />
      {pages.length === 0 && <p className="muted small pad">No pages yet</p>}
      <div className="sidebar-footer">
        <ThemeToggle />
      </div>
    </aside>
  )
}

function PageTree({
  pages,
  parentId,
  onAdd,
  depth,
}: {
  pages: PageSummary[]
  parentId: string | null
  onAdd: (parent: string) => void
  depth: number
}) {
  // The sidebar lives outside <Routes>, so read the page id from the URL
  const activeId = useLocation().pathname.match(/^\/pages\/([^/]+)/)?.[1]
  const { reload } = usePages()
  const navigate = useNavigate()
  const children = pages.filter((p) => p.parent_id === parentId)

  const remove = async (p: PageSummary) => {
    if (!confirm(`Delete "${p.title}" and all its sub-pages?`)) return
    await api.pages.remove(p.id)
    await reload()
    if (activeId === p.id) navigate('/calendar')
  }

  return (
    <ul className="tree">
      {children.map((p) => (
        <li key={p.id}>
          <div className={`tree-row ${activeId === p.id ? 'active' : ''}`} style={{ paddingLeft: 8 + depth * 14 }}>
            <NavLink to={`/pages/${p.id}`} className="tree-link">
              <span className="tree-icon">{p.icon}</span>
              {p.title || 'Untitled'}
            </NavLink>
            <span className="tree-actions">
              <button className="icon-btn" title="Add sub-page" onClick={() => onAdd(p.id)}>
                +
              </button>
              <button className="icon-btn" title="Delete" onClick={() => remove(p)}>
                🗑
              </button>
            </span>
          </div>
          <PageTree pages={pages} parentId={p.id} onAdd={onAdd} depth={depth + 1} />
        </li>
      ))}
    </ul>
  )
}
