# Inventory & Order Management System — API Documentation

Base URL (local): `http://localhost:8000/api/v1`

Interactive docs: `http://localhost:8000/docs` (Swagger UI) · `http://localhost:8000/redoc` (ReDoc)

---

## Health

### GET /health

Check API availability.

**Response `200`**
```json
{ "status": "healthy" }
```

---

## Dashboard

### GET /dashboard

Returns aggregate stats and low-stock products.

**Response `200`**
```json
{
  "stats": {
    "total_products": 12,
    "total_customers": 5,
    "total_orders": 8,
    "low_stock_count": 2
  },
  "low_stock_products": [
    {
      "id": 1,
      "name": "Widget A",
      "sku": "WGT-001",
      "quantity": 3,
      "price": 19.99
    }
  ]
}
```

Low stock threshold is configurable via `LOW_STOCK_THRESHOLD` (default: 10).

---

## Products

### GET /products

List all products with pagination.

**Query parameters**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| skip | integer | 0 | Offset |
| limit | integer | 100 | Page size (max 500) |

**Response `200`**
```json
{
  "items": [
    {
      "id": 1,
      "name": "Widget A",
      "sku": "WGT-001",
      "price": 19.99,
      "quantity": 50
    }
  ],
  "total": 1
}
```

### GET /products/{product_id}

Get a single product by ID.

**Response `200`** — Product object  
**Response `404`** — Product not found

### POST /products

Create a new product.

**Request body**
```json
{
  "name": "Widget A",
  "sku": "WGT-001",
  "price": 19.99,
  "quantity": 50
}
```

| Field | Type | Rules |
|-------|------|-------|
| name | string | Required, 1–255 chars |
| sku | string | Required, unique, 1–100 chars |
| price | number | Required, > 0 |
| quantity | integer | Required, ≥ 0 |

**Response `201`** — Created product  
**Response `409`** — SKU already exists  
**Response `422`** — Validation error

### PUT /products/{product_id}

Update an existing product. All fields are optional.

**Request body**
```json
{
  "name": "Widget A Pro",
  "quantity": 45
}
```

**Response `200`** — Updated product  
**Response `404`** — Product not found  
**Response `409`** — SKU conflict

### DELETE /products/{product_id}

Delete a product.

**Response `204`** — Deleted  
**Response `404`** — Product not found

---

## Customers

### GET /customers

List all customers.

**Query parameters:** `skip`, `limit` (same as products)

**Response `200`**
```json
{
  "items": [
    {
      "id": 1,
      "full_name": "Jane Doe",
      "email": "jane@example.com",
      "phone": "+1-555-0100"
    }
  ],
  "total": 1
}
```

### GET /customers/{customer_id}

Get a single customer.

**Response `200`** — Customer object  
**Response `404`** — Customer not found

### POST /customers

Create a new customer.

**Request body**
```json
{
  "full_name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1-555-0100"
}
```

| Field | Type | Rules |
|-------|------|-------|
| full_name | string | Required, 1–255 chars |
| email | string | Required, valid email, unique |
| phone | string | Required, 7–50 chars |

**Response `201`** — Created customer  
**Response `409`** — Email already exists

### DELETE /customers/{customer_id}

Delete a customer.

**Response `204`** — Deleted  
**Response `404`** — Customer not found  
**Response `409`** — Customer has existing orders

---

## Orders

### GET /orders

List all orders (newest first).

**Query parameters:** `skip`, `limit`

**Response `200`**
```json
{
  "items": [
    {
      "id": 1,
      "customer_id": 1,
      "customer_name": "Jane Doe",
      "customer_email": "jane@example.com",
      "total_amount": "59.97",
      "created_at": "2026-06-19T10:30:00Z",
      "items": [
        {
          "id": 1,
          "product_id": 1,
          "product_name": "Widget A",
          "product_sku": "WGT-001",
          "quantity": 3,
          "unit_price": "19.99",
          "subtotal": "59.97"
        }
      ]
    }
  ],
  "total": 1
}
```

### GET /orders/{order_id}

Get a single order with line items.

**Response `200`** — Order object  
**Response `404`** — Order not found

### POST /orders

Create a new order. Stock is reduced automatically; total is calculated server-side.

**Request body**
```json
{
  "customer_id": 1,
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 2, "quantity": 1 }
  ]
}
```

| Field | Type | Rules |
|-------|------|-------|
| customer_id | integer | Required, must exist |
| items | array | Required, min 1 item |
| items[].product_id | integer | Required, must exist |
| items[].quantity | integer | Required, > 0 |

**Business rules**
- Duplicate products in the same order are rejected
- Insufficient stock returns `400`
- Product quantities are decremented atomically on success
- `total_amount`, `unit_price`, and `subtotal` are computed by the server

**Response `201`** — Created order  
**Response `400`** — Insufficient stock  
**Response `404`** — Customer or product not found  
**Response `422`** — Validation error

### DELETE /orders/{order_id}

Delete an order and restore product stock.

**Response `204`** — Deleted  
**Response `404`** — Order not found

---

## Error Responses

All errors follow FastAPI's standard format:

```json
{ "detail": "Human-readable error message" }
```

Validation errors (`422`):
```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "price"],
      "msg": "Input should be greater than 0",
      "input": -5
    }
  ]
}
```

---

## Status Codes Summary

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 204 | Deleted (no content) |
| 400 | Business rule violation (e.g. insufficient stock) |
| 404 | Resource not found |
| 409 | Conflict (duplicate SKU/email, customer with orders) |
| 422 | Validation error |
