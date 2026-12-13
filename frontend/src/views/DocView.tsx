import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import type { PartialBlock } from '@blocknote/core'
import { BlockNoteView } from '@blocknote/mantine'
import { useCreateBlockNote } from '@blocknote/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, type Page } from '../api'
import { usePages } from '../pagesContext'
import { useResolvedTheme } from '../theme'

const ICONS = ['📄', '📝', '📚', '💡', '🎯', '🗂️', '🧠', '🏠', '✈️', '🍳', '💼', '⭐']

/** Debounced saver: calls fn at most once per `ms` after the last change. */
function useDebounced<T>(fn: (v: T) => void, ms: number) {
  const timer = useRef<number | undefined>(undefined)
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return useMemo(
    () => (v: T) => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => fnRef.current(v), ms)
    },
    [ms],
  )
}

export function DocView() {
  const { id } = useParams()
  const [page, setPage] = useState<Page | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setPage(null)
    setError(null)
    api.pages.get(id).then(setPage, (e) => setError(String(e)))
  }, [id])

  if (error) return <div className="page muted">Page not found.</div>
  if (!page) return <div className="page muted">Loading…</div>
  // key forces a fresh editor per page
  return <DocEditor key={page.id} page={page} />
}

function DocEditor({ page }: { page: Page }) {
  const { patchLocal } = usePages()
  const [title, setTitle] = useState(page.title)
  const [icon, setIcon] = useState(page.icon)
  const [pickIcon, setPickIcon] = useState(false)
  const [status, setStatus] = useState<'saved' | 'saving'>('saved')
  const theme = useResolvedTheme()

  const editor = useCreateBlockNote({
    initialContent: page.content.length ? (page.content as PartialBlock[]) : undefined,
  })

  const save = async (changes: Partial<Page>) => {
    setStatus('saving')
    await api.pages.update(page.id, changes)
    setStatus('saved')
  }
  const saveContent = useDebounced(() => save({ content: editor.document }), 600)
  const saveTitle = useDebounced((t: string) => save({ title: t }), 400)

  return (
    <div className="doc">
      <div className="doc-head">
        <button className="doc-icon" onClick={() => setPickIcon((v) => !v)} title="Change icon">
          {icon}
        </button>
        {pickIcon && (
          <div className="icon-picker">
            {ICONS.map((i) => (
              <button
                key={i}
                onClick={() => {
                  setIcon(i)
                  setPickIcon(false)
                  patchLocal(page.id, { icon: i })
                  save({ icon: i })
                }}
              >
                {i}
              </button>
            ))}
          </div>
        )}
        <input
          className="doc-title"
          placeholder="Untitled"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            patchLocal(page.id, { title: e.target.value })
            saveTitle(e.target.value)
          }}
        />
        <span className="muted small save-status">{status === 'saving' ? 'Saving…' : 'Saved'}</span>
      </div>
      <BlockNoteView editor={editor} onChange={() => saveContent(undefined)} theme={theme} />
    </div>
  )
}
