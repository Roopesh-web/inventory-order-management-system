from sqlalchemy.orm import Session

from app.config import settings
from app.models.customer import Customer
from app.models.order import Order
from app.models.product import Product
from app.schemas.dashboard import DashboardResponse, DashboardStats, LowStockProduct


def get_dashboard(db: Session) -> DashboardResponse:
    total_products = db.query(Product).count()
    total_customers = db.query(Customer).count()
    total_orders = db.query(Order).count()

    low_stock_products = (
        db.query(Product)
        .filter(Product.quantity <= settings.LOW_STOCK_THRESHOLD)
        .order_by(Product.quantity.asc())
        .limit(20)
        .all()
    )

    return DashboardResponse(
        stats=DashboardStats(
            total_products=total_products,
            total_customers=total_customers,
            total_orders=total_orders,
            low_stock_count=len(low_stock_products),
        ),
        low_stock_products=[
            LowStockProduct(
                id=p.id,
                name=p.name,
                sku=p.sku,
                quantity=p.quantity,
                price=float(p.price),
            )
            for p in low_stock_products
        ],
    )
