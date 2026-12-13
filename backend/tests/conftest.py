import os

import pytest
from fastapi.testclient import TestClient

# Use a dedicated database so tests never touch real data.
os.environ["MONGO_DB"] = "tasks_manager_test"

from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402

settings.mongo_db = "tasks_manager_test"


@pytest.fixture()
def client():
    with TestClient(app) as c:
        for coll in ("tasks", "expenses", "wishlists", "pages"):
            c.portal.call(_drop, coll)
        yield c


async def _drop(coll: str):
    from app.db import get_db

    await get_db()[coll].delete_many({})
