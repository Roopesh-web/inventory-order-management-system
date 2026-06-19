from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.order import Order, OrderItem
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderItemResponse, OrderResponse
from app.services.customer_service import get_customer_by_id


def _build_order_response(order: Order) -> OrderResponse:
    return OrderResponse(
        id=order.id,
        customer_id=order.customer_id,
        customer_name=order.customer.full_name,
        customer_email=order.customer.email,
        total_amount=order.total_amount,
        created_at=order.created_at,
        items=[
            OrderItemResponse(
                id=item.id,
                product_id=item.product_id,
                product_name=item.product.name,
                product_sku=item.product.sku,
                quantity=item.quantity,
                unit_price=item.unit_price,
                subtotal=item.subtotal,
            )
            for item in order.items
        ],
    )


def get_orders(db: Session, skip: int = 0, limit: int = 100) -> tuple[list[OrderResponse], int]:
    query = db.query(Order)
    total = query.count()
    orders = (
        query.options(
            joinedload(Order.customer),
            joinedload(Order.items).joinedload(OrderItem.product),
        )
        .order_by(Order.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [_build_order_response(order) for order in orders], total


def get_order_by_id(db: Session, order_id: int) -> OrderResponse:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.customer),
            joinedload(Order.items).joinedload(OrderItem.product),
        )
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return _build_order_response(order)


def create_order(db: Session, data: OrderCreate) -> OrderResponse:
    customer = get_customer_by_id(db, data.customer_id)

    product_ids = [item.product_id for item in data.items]
    products = db.query(Product).filter(Product.id.in_(product_ids)).all()
    products_map = {product.id: product for product in products}

    if len(products_map) != len(product_ids):
        missing = set(product_ids) - set(products_map.keys())
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Products not found: {sorted(missing)}",
        )

    order_items: list[OrderItem] = []
    total_amount = Decimal("0.00")

    for item in data.items:
        product = products_map[item.product_id]
        if product.quantity < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). "
                f"Available: {product.quantity}, requested: {item.quantity}",
            )

        unit_price = Decimal(str(product.price))
        subtotal = unit_price * item.quantity
        total_amount += subtotal

        order_items.append(
            OrderItem(
                product_id=product.id,
                quantity=item.quantity,
                unit_price=unit_price,
                subtotal=subtotal,
            )
        )
        product.quantity -= item.quantity

    order = Order(customer_id=customer.id, total_amount=total_amount, items=order_items)
    db.add(order)
    db.commit()
    db.refresh(order)

    return get_order_by_id(db, order.id)


def delete_order(db: Session, order_id: int) -> None:
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    for item in order.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product:
            product.quantity += item.quantity

    db.delete(order)
    db.commit()
