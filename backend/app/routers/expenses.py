from datetime import date, datetime, time, timezone

from fastapi import APIRouter, Query, Response

from .. import crud
from ..db import get_db
from ..models import CategoryTotal, ExpenseIn, ExpenseOut, ExpensePatch

router = APIRouter(prefix="/api/expenses", tags=["expenses"])


def _range(start: date | None, end: date | None) -> dict:
    q: dict = {}
    if start:
        q["$gte"] = datetime.combine(start, time.min, tzinfo=timezone.utc)
    if end:
        q["$lte"] = datetime.combine(end, time.min, tzinfo=timezone.utc)
    return {"date": q} if q else {}


@router.get("", response_model=list[ExpenseOut])
async def list_expenses(
    start: date | None = Query(None), end: date | None = Query(None), category: str | None = None
):
    q = _range(start, end)
    if category:
        q["category"] = category
    return await get_db().expenses.find(q).sort("date", -1).to_list(None)


@router.get("/summary", response_model=list[CategoryTotal])
async def summary(start: date | None = Query(None), end: date | None = Query(None)):
    pipeline = [
        {"$match": _range(start, end)},
        {
            "$group": {
                "_id": {"category": "$category", "currency": "$currency"},
                "total": {"$sum": "$amount"},
                "count": {"$sum": 1},
            }
        },
        {"$sort": {"total": -1}},
    ]
    rows = await (await get_db().expenses.aggregate(pipeline)).to_list(None)
    return [
        CategoryTotal(
            category=r["_id"]["category"],
            currency=r["_id"]["currency"],
            total=round(r["total"], 2),
            count=r["count"],
        )
        for r in rows
    ]


@router.post("", response_model=ExpenseOut, status_code=201)
async def create_expense(expense: ExpenseIn):
    return await crud.create(get_db().expenses, expense)


@router.patch("/{expense_id}", response_model=ExpenseOut)
async def update_expense(expense_id: str, expense: ExpensePatch):
    return await crud.patch(get_db().expenses, expense_id, expense)


@router.delete("/{expense_id}", status_code=204)
async def delete_expense(expense_id: str):
    await crud.delete(get_db().expenses, expense_id)
    return Response(status_code=204)
