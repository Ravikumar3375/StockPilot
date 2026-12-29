
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, func, case, and_
from sqlalchemy.exc import SQLAlchemyError

from app.database.connection import get_db
from app.models.product import Product
from app.models.stock_movement import StockMovement
from app.schemas.inventory import (
    StockMovementRequest,
    StockAdjustmentRequest,
    StockMovementResponse
)
from app.routers.auth import require_roles

router = APIRouter(
    prefix="/inventory",
    tags=["Inventory Management"]
)


# ==========================================
# COMMON STOCK MOVEMENT FUNCTION
# ==========================================

def record_movement(
    db: Session,
    product: Product,
    quantity_change: int,
    movement_type: str,
    notes: str | None
):
    previous_quantity = product.quantity
    new_quantity = previous_quantity + quantity_change

    if new_quantity < 0:
        raise HTTPException(
            status_code=400,
            detail="Insufficient stock available"
        )

    product.quantity = new_quantity

    movement = StockMovement(
        product_id=product.id,
        movement_type=movement_type,
        quantity_change=quantity_change,
        previous_quantity=previous_quantity,
        new_quantity=new_quantity,
        notes=notes
    )

    db.add(movement)

    try:
        db.commit()
        db.refresh(movement)

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not process stock movement"
        )

    return movement


def process_stock_movement(
    db: Session,
    product_id: int,
    quantity_change: int,
    movement_type: str,
    notes: str | None
):
    product = db.execute(
        select(Product)
        .where(Product.id == product_id)
        .with_for_update()
    ).scalar_one_or_none()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    return record_movement(
        db,
        product,
        quantity_change,
        movement_type,
        notes
    )


# ==========================================
# STOCK IN - ADMIN AND MANAGER
# ==========================================

@router.post(
    "/stock-in",
    response_model=StockMovementResponse,
    status_code=201
)
def stock_in(
    data: StockMovementRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER"))
):
    if data.quantity <= 0:
        raise HTTPException(
            status_code=400,
            detail="Quantity must be greater than zero"
        )

    return process_stock_movement(
        db,
        data.product_id,
        data.quantity,
        "STOCK_IN",
        data.notes
    )


# ==========================================
# STOCK OUT - ALL AUTHENTICATED ROLES
# ==========================================

@router.post(
    "/stock-out",
    response_model=StockMovementResponse,
    status_code=201
)
def stock_out(
    data: StockMovementRequest,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    if data.quantity <= 0:
        raise HTTPException(
            status_code=400,
            detail="Quantity must be greater than zero"
        )

    return process_stock_movement(
        db,
        data.product_id,
        -data.quantity,
        "STOCK_OUT",
        data.notes
    )


# ==========================================
# STOCK ADJUSTMENT - ADMIN AND MANAGER
# ==========================================

@router.post(
    "/adjust",
    response_model=StockMovementResponse,
    status_code=201
)
def adjust_stock(
    data: StockAdjustmentRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER"))
):
    product = db.execute(
        select(Product)
        .where(Product.id == data.product_id)
        .with_for_update()
    ).scalar_one_or_none()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    if data.new_quantity < 0:
        raise HTTPException(
            status_code=400,
            detail="New quantity cannot be negative"
        )

    difference = data.new_quantity - product.quantity

    if difference == 0:
        raise HTTPException(
            status_code=400,
            detail="New quantity is the same as current quantity"
        )

    return record_movement(
        db,
        product,
        difference,
        "ADJUSTMENT",
        data.notes
    )


# ==========================================
# STOCK MOVEMENT HISTORY - ALL ROLES
# ==========================================

@router.get(
    "/movements",
    response_model=list[StockMovementResponse]
)
def get_stock_movements(
    product_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    query = select(StockMovement).order_by(
        StockMovement.created_at.desc(),
        StockMovement.id.desc()
    )

    if product_id is not None:
        query = query.where(
            StockMovement.product_id == product_id
        )

    return db.execute(query).scalars().all()


# ==========================================
# LOW STOCK ALERTS - ALL ROLES
# ==========================================

@router.get("/low-stock")
def get_low_stock(
    threshold: int = Query(default=5, ge=0),
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    products = db.execute(
        select(Product)
        .where(
            and_(
                Product.quantity > 0,
                Product.quantity <= threshold
            )
        )
        .order_by(Product.quantity.asc())
    ).scalars().all()

    return [
        {
            "product_id": product.id,
            "name": product.name,
            "sku": product.sku,
            "available_quantity": product.quantity,
            "threshold": threshold,
            "status": "LOW STOCK"
        }
        for product in products
    ]


# ==========================================
# INVENTORY SUMMARY - ALL ROLES
# ==========================================

@router.get("/summary")
def inventory_summary(
    threshold: int = Query(default=5, ge=0),
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    summary_query = select(
        func.count(Product.id),

        func.coalesce(
            func.sum(Product.quantity), 0
        ),

        func.coalesce(
            func.sum(Product.price * Product.quantity), 0
        ),

        func.coalesce(
            func.sum(
                case(
                    (
                        and_(
                            Product.quantity > 0,
                            Product.quantity <= threshold
                        ),
                        1
                    ),
                    else_=0
                )
            ),
            0
        ),

        func.coalesce(
            func.sum(
                case(
                    (Product.quantity == 0, 1),
                    else_=0
                )
            ),
            0
        )
    )

    result = db.execute(summary_query).one()

    (
        total_products,
        total_units,
        inventory_value,
        low_stock_products,
        out_of_stock_products
    ) = result

    return {
        "total_products": total_products,
        "total_units": total_units,
        "inventory_value": round(float(inventory_value), 2),
        "low_stock_products": low_stock_products,
        "out_of_stock_products": out_of_stock_products,
        "low_stock_threshold": threshold
    }
