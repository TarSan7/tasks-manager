import type { DateSelectArg, EventClickArg, EventDropArg, EventInput } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type EventResizeDoneArg } from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import { useCallback, useRef, useState } from 'react'
import { api, type Task, type TaskInput } from '../api'
import { TaskForm } from './TaskForm'

const toEvent = (t: Task): EventInput => ({
  id: t.id,
  title: t.title,
  start: t.start,
  end: t.end ?? undefined,
  allDay: t.all_day,
  // Styled in CSS: soft tint + thin coloured line per priority
  classNames: ['ev', `prio-${t.priority}`, ...(t.status === 'done' ? ['task-done'] : [])],
  extendedProps: { task: t },
})

type Editing = { initial: TaskInput; existing?: Task } | null

export function CalendarView() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [editing, setEditing] = useState<Editing>(null)
  const range = useRef<{ start: string; end: string } | null>(null)

  const load = useCallback(async () => {
    if (!range.current) return
    setTasks(await api.tasks.list(range.current.start, range.current.end))
  }, [])

  const onSelect = (sel: DateSelectArg) => {
    sel.view.calendar.unselect()
    setEditing({
      initial: {
        title: '',
        description: '',
        start: sel.start.toISOString(),
        end: sel.end.toISOString(),
        all_day: sel.allDay,
        status: 'todo',
        priority: 'medium',
        tags: [],
        color: null,
      },
    })
  }

  const edit = (task: Task) => {
    const { id: _id, created_at: _c, updated_at: _u, ...initial } = task
    setEditing({ initial, existing: task })
  }
  const onClick = (arg: EventClickArg) => edit(arg.event.extendedProps.task as Task)

  // Drag & drop / resize -> persist new dates
  const onMove = async (arg: EventDropArg | EventResizeDoneArg) => {
    const ev = arg.event
    try {
      await api.tasks.update(ev.id, {
        start: ev.start!.toISOString(),
        end: ev.end ? ev.end.toISOString() : null,
        all_day: ev.allDay,
      })
      await load()
    } catch (e) {
      arg.revert()
      alert(e)
    }
  }

  const save = async (t: TaskInput) => {
    if (editing?.existing) await api.tasks.update(editing.existing.id, t)
    else await api.tasks.create(t)
    setEditing(null)
    await load()
  }

  const remove = async () => {
    if (!editing?.existing) return
    await api.tasks.remove(editing.existing.id)
    setEditing(null)
    await load()
  }

  const toggleDone = async (t: Task) => {
    await api.tasks.update(t.id, { status: t.status === 'done' ? 'todo' : 'done' })
    await load()
  }

  const open = tasks.filter((t) => t.status !== 'done')

  return (
    <div className="calendar-page">
      <div className="calendar-wrap">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
          firstDay={1}
          height="100%"
          selectable
          editable
          nowIndicator
          eventDisplay="block"
          dayMaxEvents={3}
          events={tasks.map(toEvent)}
          select={onSelect}
          eventClick={onClick}
          eventDrop={onMove}
          eventResize={onMove}
          datesSet={(info) => {
            range.current = { start: info.start.toISOString(), end: info.end.toISOString() }
            load().catch(console.error)
          }}
        />
      </div>
      <aside className="panel task-panel">
        <h3 className="label">Open tasks</h3>
        <p className="muted small">Click a day or drag across time slots to add a task.</p>
        <ul className="task-list">
          {open.map((t) => (
            <li key={t.id} className={`prio-${t.priority}`}>
              <input type="checkbox" checked={false} onChange={() => toggleDone(t)} title="Mark done" />
              <button className="link" onClick={() => edit(t)}>
                {t.title}
              </button>
              <span className="muted small">{new Date(t.start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </li>
          ))}
          {open.length === 0 && <li className="muted small">Nothing open 🎉</li>}
        </ul>
      </aside>
      {editing && (
        <TaskForm
          initial={editing.initial}
          existing={editing.existing}
          onSave={save}
          onDelete={editing.existing ? remove : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
