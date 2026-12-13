import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, type PageSummary } from './api'

interface Ctx {
  pages: PageSummary[]
  reload: () => Promise<void>
  patchLocal: (id: string, changes: Partial<PageSummary>) => void
}

const PagesContext = createContext<Ctx | null>(null)

export function PagesProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<PageSummary[]>([])
  const reload = useCallback(async () => setPages(await api.pages.list()), [])
  const patchLocal = useCallback(
    (id: string, changes: Partial<PageSummary>) =>
      setPages((ps) => ps.map((p) => (p.id === id ? { ...p, ...changes } : p))),
    [],
  )
  useEffect(() => {
    reload().catch(console.error)
  }, [reload])
  return <PagesContext.Provider value={{ pages, reload, patchLocal }}>{children}</PagesContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePages() {
  const ctx = useContext(PagesContext)
  if (!ctx) throw new Error('usePages must be used inside PagesProvider')
  return ctx
}
