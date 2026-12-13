from datetime import datetime

from fastapi import APIRouter, Query, Response

from .. import crud
from ..db import get_db
from ..models import TaskIn, TaskOut, TaskPatch, TaskStatus

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskOut])
async def list_tasks(
    start: datetime | None = Query(None, description="Only tasks ending after this"),
    end: datetime | None = Query(None, description="Only tasks starting before this"),
    status: TaskStatus | None = None,
):
    q: dict = {}
    if end is not None:
        q["start"] = {"$lt": end}
    if start is not None:
        # task overlaps window if its end (or start, when no end) is >= window start
        q["$or"] = [{"end": {"$gte": start}}, {"end": None, "start": {"$gte": start}}]
    if status is not None:
        q["status"] = status.value
    return await get_db().tasks.find(q).sort("start", 1).to_list(None)


@router.post("", response_model=TaskOut, status_code=201)
async def create_task(task: TaskIn):
    return await crud.create(get_db().tasks, task)


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: str):
    return await crud.get_or_404(get_db().tasks, task_id)


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(task_id: str, task: TaskPatch):
    return await crud.patch(get_db().tasks, task_id, task)


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: str):
    await crud.delete(get_db().tasks, task_id)
    return Response(status_code=204)
