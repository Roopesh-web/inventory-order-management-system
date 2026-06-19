from pydantic import BaseModel, ConfigDict


class DashboardStats(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_count: int


class LowStockProduct(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sku: str
    quantity: int
    price: float


class DashboardResponse(BaseModel):
    stats: DashboardStats
    low_stock_products: list[LowStockProduct]
