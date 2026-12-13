import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Sidebar } from './components/Sidebar'
import { PagesProvider } from './pagesContext'
import { CalendarView } from './views/CalendarView'
import { ExpensesView } from './views/ExpensesView'
import { WishlistsView } from './views/WishlistsView'

// The block editor is large; load it only when a page is opened
const DocView = lazy(() => import('./views/DocView').then((m) => ({ default: m.DocView })))

export default function App() {
  // Each section has its own accent colour (see .c-* classes in index.css)
  const section = useLocation().pathname.split('/')[1] || 'calendar'
  return (
    <PagesProvider>
      <div className="layout">
        <Sidebar />
        <main className={`content c-${section}`}>
          <Routes>
            <Route path="/" element={<Navigate to="/calendar" replace />} />
            <Route path="/calendar" element={<CalendarView />} />
            <Route path="/expenses" element={<ExpensesView />} />
            <Route path="/wishlists" element={<WishlistsView />} />
            <Route
              path="/pages/:id"
              element={
                <Suspense fallback={<div className="page muted">Loading…</div>}>
                  <DocView />
                </Suspense>
              }
            />
          </Routes>
        </main>
      </div>
    </PagesProvider>
  )
}
