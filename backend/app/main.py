from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import db
from .config import settings
from .routers import expenses, pages, tasks, wishlists


@asynccontextmanager
async def lifespan(_: FastAPI):
    await db.connect()
    yield
    await db.disconnect()


app = FastAPI(title="Tasks Manager", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (tasks.router, expenses.router, wishlists.router, pages.router):
    app.include_router(r)


@app.get("/api/health")
async def health():
    await db.get_db().command("ping")
    return {"status": "ok"}
