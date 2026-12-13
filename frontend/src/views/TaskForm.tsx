import { useState, type FormEvent } from 'react'
import type { Task, TaskInput } from '../api'
import { Modal } from '../components/Modal'
import { toDateInput, toDateTimeInput } from '../dates'

interface Props {
  initial: TaskInput
  existing?: Task
  onSave: (t: TaskInput) => Promise<void>
  onDelete?: () => Promise<void>
  onClose: () => void
}

export function TaskForm({ initial, existing, onSave, onDelete, onClose }: Props) {
  const [t, setT] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof TaskInput>(k: K, v: TaskInput[K]) => setT((x) => ({ ...x, [k]: v }))

  // Inputs work in local time; convert back to ISO on change.
  // All-day ends are stored exclusive (like the calendar) but shown inclusive: 15–15, not 15–16.
  const inputValue = (iso: string | null, isEnd = false) => {
    if (!iso) return ''
    const d = new Date(iso)
    if (!t.all_day) return toDateTimeInput(d)
    if (isEnd) d.setDate(d.getDate() - 1)
    return toDateInput(d)
  }
  const fromInput = (v: string, isEnd = false) => {
    if (!v) return null
    if (!t.all_day) return new Date(v).toISOString()
    const d = new Date(`${v}T00:00`)
    if (isEnd) d.setDate(d.getDate() + 1)
    return d.toISOString()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (t.end && new Date(t.end) < new Date(t.start)) return setError('End must be after start')
    try {
      await onSave({ ...t, title: t.title.trim() })
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <Modal title={existing ? 'Edit task' : 'New task'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          Title
          <input autoFocus required value={t.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label>
          Description
          <textarea rows={3} value={t.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <label className="row">
          <input type="checkbox" checked={t.all_day} onChange={(e) => set('all_day', e.target.checked)} />
          All day
        </label>
        <div className="grid2">
          <label>
            Start
            <input
              required
              type={t.all_day ? 'date' : 'datetime-local'}
              value={inputValue(t.start)}
              onChange={(e) => set('start', fromInput(e.target.value) ?? t.start)}
            />
          </label>
          <label>
            End
            <input
              type={t.all_day ? 'date' : 'datetime-local'}
              value={inputValue(t.end, true)}
              onChange={(e) => set('end', fromInput(e.target.value, true))}
            />
          </label>
          <label>
            Status
            <select value={t.status} onChange={(e) => set('status', e.target.value as TaskInput['status'])}>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label>
            Priority
            <select value={t.priority} onChange={(e) => set('priority', e.target.value as TaskInput['priority'])}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        <label>
          Tags (comma separated)
          <input
            value={t.tags.join(', ')}
            onChange={(e) => set('tags', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <footer className="form-actions">
          {onDelete && (
            <button type="button" className="btn danger" onClick={onDelete}>
              Delete
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save
          </button>
        </footer>
      </form>
    </Modal>
  )
}
