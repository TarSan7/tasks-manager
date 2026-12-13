"""Small generic helpers shared by the resource routers."""
from datetime import date, datetime, time, timezone
from enum import Enum
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException
from pydantic import BaseModel
from pymongo import ReturnDocument
from pymongo.asynchronous.collection import AsyncCollection

from .models import now


def oid(id_: str) -> ObjectId:
    try:
        return ObjectId(id_)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=404, detail="Not found")


def to_mongo(model: BaseModel, *, exclude_unset: bool = False) -> dict[str, Any]:
    # BSON has no plain `date`, so dates are stored as midnight-UTC datetimes
    data = model.model_dump(exclude_unset=exclude_unset)
    return _bsonify(data)


def _bsonify(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: _bsonify(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_bsonify(v) for v in value]
    if isinstance(value, Enum):
        return value.value
    if isinstance(value, date) and not isinstance(value, datetime):
        return datetime.combine(value, time.min, tzinfo=timezone.utc)
    return value


async def create(coll: AsyncCollection, model: BaseModel) -> dict:
    doc = to_mongo(model)
    doc["created_at"] = doc["updated_at"] = now()
    res = await coll.insert_one(doc)
    doc["_id"] = res.inserted_id
    return doc


async def get_or_404(coll: AsyncCollection, id_: str, projection: dict | None = None) -> dict:
    doc = await coll.find_one({"_id": oid(id_)}, projection)
    if doc is None:
        raise HTTPException(status_code=404, detail="Not found")
    return doc


async def patch(coll: AsyncCollection, id_: str, model: BaseModel) -> dict:
    changes = to_mongo(model, exclude_unset=True)
    changes["updated_at"] = now()
    return await update(coll, {"_id": oid(id_)}, {"$set": changes})


async def update(coll: AsyncCollection, filter_: dict, update_: dict) -> dict:
    """Apply a raw MongoDB update to one document and return its new state."""
    doc = await coll.find_one_and_update(filter_, update_, return_document=ReturnDocument.AFTER)
    if doc is None:
        raise HTTPException(status_code=404, detail="Not found")
    return doc


async def delete(coll: AsyncCollection, id_: str) -> None:
    _id = oid(id_)
    res = await coll.delete_one({"_id": _id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")


async def delete_many(coll: AsyncCollection, ids: list[str]) -> None:
    _ids = [oid(i) for i in ids]
    await coll.delete_many({"_id": {"$in": _ids}})
