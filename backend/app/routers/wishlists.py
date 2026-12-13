from fastapi import APIRouter, Response

from .. import crud
from ..db import get_db
from ..models import WishItem, WishListIn, WishListOut, WishListPatch, now

router = APIRouter(prefix="/api/wishlists", tags=["wishlists"])


@router.get("", response_model=list[WishListOut])
async def list_wishlists():
    return await get_db().wishlists.find().sort("created_at", 1).to_list(None)


@router.post("", response_model=WishListOut, status_code=201)
async def create_wishlist(wl: WishListIn):
    return await crud.create(get_db().wishlists, wl)


@router.get("/{wl_id}", response_model=WishListOut)
async def get_wishlist(wl_id: str):
    return await crud.get_or_404(get_db().wishlists, wl_id)


@router.patch("/{wl_id}", response_model=WishListOut)
async def update_wishlist(wl_id: str, wl: WishListPatch):
    return await crud.patch(get_db().wishlists, wl_id, wl)


@router.delete("/{wl_id}", status_code=204)
async def delete_wishlist(wl_id: str):
    await crud.delete(get_db().wishlists, wl_id)
    return Response(status_code=204)


@router.post("/{wl_id}/items", response_model=WishListOut, status_code=201)
async def add_item(wl_id: str, item: WishItem):
    return await crud.update(
        get_db().wishlists,
        {"_id": crud.oid(wl_id)},
        {"$push": {"items": crud.to_mongo(item)}, "$set": {"updated_at": now()}},
    )


@router.put("/{wl_id}/items/{item_id}", response_model=WishListOut)
async def update_item(wl_id: str, item_id: str, item: WishItem):
    data = crud.to_mongo(item)
    data["id"] = item_id
    return await crud.update(
        get_db().wishlists,
        {"_id": crud.oid(wl_id), "items.id": item_id},
        {"$set": {"items.$": data, "updated_at": now()}},
    )


@router.delete("/{wl_id}/items/{item_id}", response_model=WishListOut)
async def delete_item(wl_id: str, item_id: str):
    return await crud.update(
        get_db().wishlists,
        {"_id": crud.oid(wl_id)},
        {"$pull": {"items": {"id": item_id}}, "$set": {"updated_at": now()}},
    )
