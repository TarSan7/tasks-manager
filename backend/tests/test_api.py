def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_task_crud_and_range(client):
    r = client.post("/api/tasks", json={"title": "Dentist", "start": "2026-12-15T10:00:00Z",
                                       "end": "2026-12-15T11:00:00Z"})
    assert r.status_code == 201, r.text
    task = r.json()
    client.post("/api/tasks", json={"title": "Later", "start": "2027-02-01T09:00:00Z"})

    in_dec = client.get("/api/tasks", params={"start": "2026-12-01T00:00:00Z",
                                              "end": "2027-01-01T00:00:00Z"}).json()
    assert [t["title"] for t in in_dec] == ["Dentist"]

    r = client.patch(f"/api/tasks/{task['id']}", json={"status": "done"})
    assert r.json()["status"] == "done" and r.json()["title"] == "Dentist"

    assert client.delete(f"/api/tasks/{task['id']}").status_code == 204
    assert client.get(f"/api/tasks/{task['id']}").status_code == 404
    assert client.get("/api/tasks/not-an-id").status_code == 404


def test_expenses_and_summary(client):
    for title, amount, cat in [("Bread", 3.5, "Food"), ("Cheese", 6.5, "Food"), ("Bus", 2.8, "Transport")]:
        assert client.post("/api/expenses", json={"title": title, "amount": amount,
                                                  "category": cat, "date": "2026-12-05"}).status_code == 201
    client.post("/api/expenses", json={"title": "Old", "amount": 100, "category": "Food", "date": "2026-10-01"})

    items = client.get("/api/expenses", params={"start": "2026-12-01", "end": "2026-12-31"}).json()
    assert len(items) == 3 and items[0]["date"] == "2026-12-05"

    summary = client.get("/api/expenses/summary", params={"start": "2026-12-01", "end": "2026-12-31"}).json()
    assert summary[0] == {"category": "Food", "currency": "EUR", "total": 10.0, "count": 2}
    assert client.post("/api/expenses", json={"title": "x", "amount": -1, "date": "2026-12-01"}).status_code == 422


def test_wishlist_items(client):
    wl = client.post("/api/wishlists", json={"name": "Birthday"}).json()
    wl = client.post(f"/api/wishlists/{wl['id']}/items", json={"title": "Book", "price": 20}).json()
    item = wl["items"][0]
    wl = client.put(f"/api/wishlists/{wl['id']}/items/{item['id']}",
                    json={**item, "purchased": True}).json()
    assert wl["items"][0]["purchased"] is True
    wl = client.delete(f"/api/wishlists/{wl['id']}/items/{item['id']}").json()
    assert wl["items"] == []


def test_pages_tree(client):
    root = client.post("/api/pages", json={"title": "Root"}).json()
    child = client.post("/api/pages", json={"title": "Child", "parent_id": root["id"],
                                            "content": [{"type": "paragraph", "content": "hi"}]}).json()
    grand = client.post("/api/pages", json={"title": "Grand", "parent_id": child["id"]}).json()

    listing = client.get("/api/pages").json()
    assert len(listing) == 3 and "content" not in listing[0]
    assert client.get(f"/api/pages/{child['id']}").json()["content"][0]["content"] == "hi"

    # can't move a page into its own descendant
    assert client.patch(f"/api/pages/{root['id']}", json={"parent_id": grand["id"]}).status_code == 400

    assert client.delete(f"/api/pages/{root['id']}").status_code == 204
    assert client.get("/api/pages").json() == []
