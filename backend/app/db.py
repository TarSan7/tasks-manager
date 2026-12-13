from pymongo import AsyncMongoClient, ASCENDING
from pymongo.asynchronous.database import AsyncDatabase

from .config import settings

_client: AsyncMongoClient | None = None


def get_db() -> AsyncDatabase:
    assert _client is not None, "Mongo client not initialised"
    return _client[settings.mongo_db]


async def connect(url: str | None = None) -> None:
    global _client
    _client = AsyncMongoClient(url or settings.mongo_url, tz_aware=True)
    await ensure_indexes(get_db())


async def ensure_indexes(db: AsyncDatabase) -> None:
    await db.tasks.create_index([("start", ASCENDING)])
    await db.expenses.create_index([("date", ASCENDING)])
    await db.pages.create_index([("parent_id", ASCENDING), ("order", ASCENDING)])


async def disconnect() -> None:
    global _client
    if _client is not None:
        await _client.close()
        _client = None
