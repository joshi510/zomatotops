def test_auth_login_and_rbac_guards(client, admin_token):
    # Invalid login returns 401
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "test.admin@aurelia.in", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401

    # Unauthenticated admin route returns 401
    no_auth = client.get("/api/v1/admin/dashboard")
    assert no_auth.status_code == 401

    # Register public customer -> role forced to CUSTOMER -> admin endpoint returns 403
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Priya Customer",
            "email": "priya@example.com",
            "phone": "9825011234",
            "password": "CustomerPass123",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["role"] == "CUSTOMER"

    cust_login = client.post(
        "/api/v1/auth/login",
        json={"email": "priya@example.com", "password": "CustomerPass123"},
    )
    cust_token = cust_login.json()["access_token"]
    forbidden = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {cust_token}"},
    )
    assert forbidden.status_code == 403

    # Valid admin access returns 200
    ok_admin = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert ok_admin.status_code == 200


def test_category_product_order_stock_and_public_flows(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Create category
    cat_res = client.post(
        "/api/v1/admin/categories",
        headers=headers,
        json={"name": "Rings", "slug": "rings", "description": "Diamond rings", "is_active": True},
    )
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["id"]

    # Create product
    prod_res = client.post(
        "/api/v1/admin/products",
        headers=headers,
        json={
            "name": "Aurelia Solitaire",
            "slug": "aurelia-solitaire",
            "description": "Handcrafted 18K solitaire ring",
            "short_description": "18K diamond ring",
            "sku": "AUR-SOL-01",
            "category_id": cat_id,
            "price": "150000.00",
            "discount_price": "140000.00",
            "metal_type": "Gold",
            "purity": "18K",
            "weight": "4.250",
            "stock_quantity": 5,
            "is_featured": True,
            "is_active": True,
        },
    )
    assert prod_res.status_code == 201
    prod_id = prod_res.json()["id"]

    # Public search & filtering
    list_res = client.get("/api/v1/products?q=Solitaire&category=rings")
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # Cannot delete category with products
    del_cat = client.delete(f"/api/v1/admin/categories/{cat_id}", headers=headers)
    assert del_cat.status_code == 400

    # Place order with insufficient stock -> 400
    bad_order = client.post(
        "/api/v1/orders",
        json={
            "customer_name": "Guest Buyer",
            "email": "guest@example.com",
            "phone": "9876543210",
            "shipping_address": "CG Road, Navrangpura",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "postal_code": "380016",
            "items": [{"product_id": prod_id, "quantity": 99}],
        },
    )
    assert bad_order.status_code == 400

    # Place valid order -> stock reduces 5 -> 3 and backend calculates 140000 * 2 = 280000
    order_res = client.post(
        "/api/v1/orders",
        json={
            "customer_name": "Guest Buyer",
            "email": "guest@example.com",
            "phone": "9876543210",
            "shipping_address": "CG Road, Navrangpura",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "postal_code": "380016",
            "items": [{"product_id": prod_id, "quantity": 2}],
        },
    )
    assert order_res.status_code == 201
    order_data = order_res.json()
    assert float(order_data["total_amount"]) == 280000.0
    assert client.get(f"/api/v1/products/{prod_id}").json()["stock_quantity"] == 3

    # Cancel order -> stock restored 3 -> 5
    cancel_res = client.put(
        f"/api/v1/admin/orders/{order_data['id']}/status",
        headers=headers,
        json={"order_status": "Cancelled"},
    )
    assert cancel_res.status_code == 200
    assert client.get(f"/api/v1/products/{prod_id}").json()["stock_quantity"] == 5

    # Enquiry submission
    enq_res = client.post(
        "/api/v1/enquiries",
        json={
            "full_name": "Guest Buyer",
            "email": "guest@example.com",
            "phone": "9876543210",
            "subject": "Custom Ring",
            "message": "Interested in bespoke emerald cut solitaire ring.",
        },
    )
    assert enq_res.status_code == 201

    # Newsletter subscription + duplicate rejection
    news1 = client.post("/api/v1/newsletter/subscribe", json={"email": "sub@example.com"})
    assert news1.status_code == 201
    news2 = client.post("/api/v1/newsletter/subscribe", json={"email": "sub@example.com"})
    assert news2.status_code == 409

    # Review moderation
    rev_res = client.post(
        f"/api/v1/products/{prod_id}/reviews",
        json={"customer_name": "Guest Buyer", "rating": 5, "comment": "Superb diamond clarity."},
    )
    assert rev_res.status_code == 201
    rev_id = rev_res.json()["id"]
    assert client.get(f"/api/v1/products/{prod_id}/reviews").json() == []

    approve = client.put(
        f"/api/v1/admin/reviews/{rev_id}/approval",
        headers=headers,
        json={"is_approved": True},
    )
    assert approve.status_code == 200
    assert len(client.get(f"/api/v1/products/{prod_id}/reviews").json()) == 1
