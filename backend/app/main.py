from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import Base, engine

# Database models
from app.models.product import Product
from app.models.category import Category
from app.models.supplier import Supplier
from app.models.stock_movement import StockMovement
from app.models.purchase_order import PurchaseOrder, PurchaseOrderItem
from app.models.customer import Customer
from app.models.sales_order import SalesOrder, SalesOrderItem
from app.models.user import User
from app.models.support_ticket import SupportTicket

# API routers
from app.routers.products import router as products_router
from app.routers.categories import router as categories_router
from app.routers.suppliers import router as suppliers_router
from app.routers.inventory import router as inventory_router
from app.routers.purchase_orders import router as purchase_orders_router
from app.routers.customers import router as customers_router
from app.routers.sales_orders import router as sales_orders_router
from app.routers.auth import router as auth_router
from app.routers.users import router as users_router
from app.routers.support import router as support_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield
    engine.dispose()


app = FastAPI(
    title="StockPilot API",
    description="Inventory and Order Management System",
    version="1.5.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Authentication and user management
app.include_router(auth_router)
app.include_router(users_router)

# Application modules
app.include_router(products_router)
app.include_router(categories_router)
app.include_router(suppliers_router)
app.include_router(inventory_router)
app.include_router(purchase_orders_router)
app.include_router(customers_router)
app.include_router(sales_orders_router)

# Contact Support
app.include_router(support_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to StockPilot API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }