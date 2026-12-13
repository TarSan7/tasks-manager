"""Pydantic schemas. Each resource has a Create model (input) and an Out model (with id)."""
from datetime import date as Date, datetime, timezone
from enum import Enum
from typing import Any, Annotated
from uuid import uuid4

from pydantic import AliasChoices, BaseModel, BeforeValidator, Field

# Mongo ObjectId -> str
PyId = Annotated[str, BeforeValidator(str)]


def now() -> datetime:
    return datetime.now(timezone.utc)


class Doc(BaseModel):
    id: PyId = Field(validation_alias=AliasChoices("_id", "id"))
    created_at: datetime | None = None
    updated_at: datetime | None = None



# ---------- Tasks ----------
class TaskStatus(str, Enum):
    todo = "todo"
    in_progress = "in_progress"
    done = "done"


class Priority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class TaskIn(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    description: str = ""
    start: datetime
    end: datetime | None = None
    all_day: bool = False
    status: TaskStatus = TaskStatus.todo
    priority: Priority = Priority.medium
    tags: list[str] = []
    color: str | None = None


class TaskPatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    description: str | None = None
    start: datetime | None = None
    end: datetime | None = None
    all_day: bool | None = None
    status: TaskStatus | None = None
    priority: Priority | None = None
    tags: list[str] | None = None
    color: str | None = None


class TaskOut(TaskIn, Doc):
    pass


# ---------- Expenses ----------
class ExpenseIn(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    amount: float = Field(gt=0)
    currency: str = Field(default="EUR", min_length=3, max_length=3)
    category: str = "Other"
    date: Date
    note: str = ""


class ExpensePatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    amount: float | None = Field(default=None, gt=0)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    category: str | None = None
    date: Date | None = None
    note: str | None = None


class ExpenseOut(ExpenseIn, Doc):
    pass


class CategoryTotal(BaseModel):
    category: str
    currency: str
    total: float
    count: int


# ---------- Wish lists ----------
class WishItem(BaseModel):
    id: str = Field(default_factory=lambda: uuid4().hex)
    title: str = Field(min_length=1, max_length=300)
    url: str | None = None
    price: float | None = Field(default=None, ge=0)
    currency: str = "EUR"
    priority: Priority = Priority.medium
    purchased: bool = False
    note: str = ""


class WishListIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = ""
    emoji: str = "🎁"
    items: list[WishItem] = []


class WishListPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    emoji: str | None = None
    items: list[WishItem] | None = None


class WishListOut(WishListIn, Doc):
    pass


# ---------- Pages (Notion-like) ----------
class PageIn(BaseModel):
    title: str = ""
    icon: str = "📄"
    parent_id: str | None = None
    order: float = 0
    # Block-editor document (BlockNote JSON): list of blocks
    content: list[dict[str, Any]] = []


class PagePatch(BaseModel):
    title: str | None = None
    icon: str | None = None
    parent_id: str | None = None
    order: float | None = None
    content: list[dict[str, Any]] | None = None


class PageOut(PageIn, Doc):
    pass


class PageSummary(Doc):
    """Page without its (potentially large) content, for the sidebar tree."""
    title: str
    icon: str
    parent_id: str | None = None
    order: float = 0
