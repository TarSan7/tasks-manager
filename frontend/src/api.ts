export type Status = 'todo' | 'in_progress' | 'done'
export type Priority = 'low' | 'medium' | 'high'

interface Doc {
  id: string
  created_at?: string
  updated_at?: string
}

export interface TaskInput {
  title: string
  description: string
  start: string
  end: string | null
  all_day: boolean
  status: Status
  priority: Priority
  tags: string[]
  color: string | null
}
export type Task = TaskInput & Doc

export interface ExpenseInput {
  title: string
  amount: number
  currency: string
  category: string
  date: string // YYYY-MM-DD
  note: string
}
export type Expense = ExpenseInput & Doc
export interface CategoryTotal {
  category: string
  currency: string
  total: number
  count: number
}

export interface WishItem {
  id?: string
  title: string
  url: string | null
  price: number | null
  currency: string
  priority: Priority
  purchased: boolean
  note: string
}
export interface WishList extends Doc {
  name: string
  description: string
  emoji: string
  items: Required<WishItem>[]
}

export interface PageSummary extends Doc {
  title: string
  icon: string
  parent_id: string | null
  order: number
}
export interface Page extends PageSummary {
  content: unknown[]
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`${method} ${url} failed (${res.status}): ${detail}`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

const qs = (params: Record<string, string | undefined>) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => v !== undefined && p.set(k, v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const api = {
  tasks: {
    list: (start?: string, end?: string) => request<Task[]>('GET', `/api/tasks${qs({ start, end })}`),
    create: (t: TaskInput) => request<Task>('POST', '/api/tasks', t),
    update: (id: string, t: Partial<TaskInput>) => request<Task>('PATCH', `/api/tasks/${id}`, t),
    remove: (id: string) => request<void>('DELETE', `/api/tasks/${id}`),
  },
  expenses: {
    list: (start?: string, end?: string) => request<Expense[]>('GET', `/api/expenses${qs({ start, end })}`),
    summary: (start?: string, end?: string) =>
      request<CategoryTotal[]>('GET', `/api/expenses/summary${qs({ start, end })}`),
    create: (e: ExpenseInput) => request<Expense>('POST', '/api/expenses', e),
    update: (id: string, e: Partial<ExpenseInput>) => request<Expense>('PATCH', `/api/expenses/${id}`, e),
    remove: (id: string) => request<void>('DELETE', `/api/expenses/${id}`),
  },
  wishlists: {
    list: () => request<WishList[]>('GET', '/api/wishlists'),
    create: (w: Partial<WishList>) => request<WishList>('POST', '/api/wishlists', w),
    update: (id: string, w: Partial<WishList>) => request<WishList>('PATCH', `/api/wishlists/${id}`, w),
    remove: (id: string) => request<void>('DELETE', `/api/wishlists/${id}`),
    addItem: (id: string, item: WishItem) => request<WishList>('POST', `/api/wishlists/${id}/items`, item),
    updateItem: (id: string, itemId: string, item: WishItem) =>
      request<WishList>('PUT', `/api/wishlists/${id}/items/${itemId}`, item),
    removeItem: (id: string, itemId: string) =>
      request<WishList>('DELETE', `/api/wishlists/${id}/items/${itemId}`),
  },
  pages: {
    list: () => request<PageSummary[]>('GET', '/api/pages'),
    get: (id: string) => request<Page>('GET', `/api/pages/${id}`),
    create: (p: Partial<Page>) => request<Page>('POST', '/api/pages', p),
    update: (id: string, p: Partial<Page>) => request<Page>('PATCH', `/api/pages/${id}`, p),
    remove: (id: string) => request<void>('DELETE', `/api/pages/${id}`),
  },
}
