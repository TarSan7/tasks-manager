# tasks-manager

A personal organiser: **calendar tasks**, **expenses**, **wish lists** and **Notion-style pages**.

| Part     | Stack                                                                   |
|----------|-------------------------------------------------------------------------|
| Backend  | Python · FastAPI · PyMongo (async)                                      |
| Database | MongoDB (NoSQL)                                                         |
| Frontend | React + TypeScript (Vite) · FullCalendar · BlockNote (block editor)     |

## Features

- **Calendar** – month / week / day views. Click a day or drag across time slots to create a task; drag or resize to reschedule; status, priority, tags. Side panel lists open tasks in the visible range.
- **Expenses** – add expenses per month, totals per currency, breakdown by category (MongoDB aggregation).
- **Wish lists** – multiple lists, items with link, price, priority and a "got it" checkbox.
- **Pages** – nested pages in the sidebar with a Notion-like block editor (`/` commands, headings, lists, checklists, tables, images…). Autosaves.
- **Theme** – Light / Dark / Auto switch at the bottom of the sidebar (Auto follows the system; the choice is remembered per browser).

## Run everything with Docker

```bash
docker compose up --build
```

Open http://localhost:8080 (API docs: http://localhost:8000/docs).

## Local development

1. MongoDB: `docker compose up -d mongo`
2. Backend (Python 3.12+):
   ```bash
   cd backend
   python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
   .venv/bin/uvicorn app.main:app --reload
   ```
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173 – `/api` is proxied to the backend on port 8000.

Settings (env vars or `backend/.env`): `MONGO_URL`, `MONGO_DB`, `CORS_ORIGINS`.

## Tests

```bash
cd backend && .venv/bin/pytest
```

Tests need MongoDB running and use a separate `tasks_manager_test` database.

## Project layout

```
backend/app/
  main.py          FastAPI app, CORS, routers
  db.py            Mongo connection + indexes
  models.py        Pydantic schemas
  crud.py          shared create/get/patch/delete helpers
  routers/         tasks, expenses, wishlists, pages
frontend/src/
  api.ts           typed API client
  components/      Sidebar (page tree), Modal
  views/           CalendarView, ExpensesView, WishlistsView, DocView
```
