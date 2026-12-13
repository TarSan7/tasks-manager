from fastapi import APIRouter, HTTPException, Response

from .. import crud
from ..db import get_db
from ..models import PageIn, PageOut, PagePatch, PageSummary

router = APIRouter(prefix="/api/pages", tags=["pages"])


@router.get("", response_model=list[PageSummary])
async def list_pages():
    """Flat list of all pages (without content); the client builds the tree from parent_id."""
    return await get_db().pages.find({}, {"content": 0}).sort("order", 1).to_list(None)


@router.post("", response_model=PageOut, status_code=201)
async def create_page(page: PageIn):
    if page.parent_id:
        await crud.get_or_404(get_db().pages, page.parent_id, {"_id": 1})
    return await crud.create(get_db().pages, page)


@router.get("/{page_id}", response_model=PageOut)
async def get_page(page_id: str):
    return await crud.get_or_404(get_db().pages, page_id)


@router.patch("/{page_id}", response_model=PageOut)
async def update_page(page_id: str, page: PagePatch):
    if page.parent_id:
        if page.parent_id == page_id or page.parent_id in await _descendants(page_id):
            raise HTTPException(status_code=400, detail="A page cannot be moved inside itself")
        await crud.get_or_404(get_db().pages, page.parent_id, {"_id": 1})
    return await crud.patch(get_db().pages, page_id, page)


@router.delete("/{page_id}", status_code=204)
async def delete_page(page_id: str):
    """Deletes the page and all its sub-pages."""
    await crud.get_or_404(get_db().pages, page_id, {"_id": 1})
    await crud.delete_many(get_db().pages, [page_id, *await _descendants(page_id)])
    return Response(status_code=204)


async def _descendants(page_id: str) -> set[str]:
    found: set[str] = set()
    frontier = [page_id]
    coll = get_db().pages
    while frontier:
        children = await coll.find({"parent_id": {"$in": frontier}}, {"_id": 1}).to_list(None)
        frontier = [str(c["_id"]) for c in children if str(c["_id"]) not in found]
        found.update(frontier)
    return found
