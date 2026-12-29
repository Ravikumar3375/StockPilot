
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database.connection import get_db
from app.models.customer import Customer
from app.models.product import Product
from app.models.stock_movement import StockMovement
from app.models.sales_order import SalesOrder, SalesOrderItem

from app.schemas.sales_order import (
    SalesOrderCreate,
    SalesOrderResponse
)

from app.routers.auth import require_roles


router = APIRouter(
    prefix="/sales-orders",
    tags=["Sales Order Management"]
)


# ==========================================
# CREATE SALES ORDER
# ALL AUTHENTICATED ROLES
# ==========================================

@router.post(
    "/",
    response_model=SalesOrderResponse,
    status_code=status.HTTP_201_CREATED
)
def create_sales_order(
    data: SalesOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    customer = db.get(Customer, data.customer_id)

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    product_ids = [item.product_id for item in data.items]

    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate products are not allowed in one sales order"
        )

    products = db.execute(
        select(Product).where(
            Product.id.in_(product_ids)
        )
    ).scalars().all()

    if len(products) != len(product_ids):
        raise HTTPException(
            status_code=404,
            detail="One or more products were not found"
        )

    product_map = {
        product.id: product
        for product in products
    }

    order = SalesOrder(
        customer_id=data.customer_id,
        status="DRAFT"
    )

    for item in data.items:
        product = product_map[item.product_id]

        order.items.append(
            SalesOrderItem(
                product_id=product.id,
                quantity=item.quantity,
                unit_price=product.price
            )
        )

    db.add(order)

    try:
        db.commit()

        return db.execute(
            select(SalesOrder)
            .options(selectinload(SalesOrder.items))
            .where(SalesOrder.id == order.id)
        ).scalar_one()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create sales order due to a database conflict"
        )


# ==========================================
# GET ALL SALES ORDERS
# ALL AUTHENTICATED ROLES
# ==========================================

@router.get(
    "/",
    response_model=list[SalesOrderResponse]
)
def get_sales_orders(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    return db.execute(
        select(SalesOrder)
        .options(selectinload(SalesOrder.items))
        .order_by(SalesOrder.id.desc())
    ).scalars().all()


# ==========================================
# GET SALES ORDER BY ID
# ALL AUTHENTICATED ROLES
# ==========================================

@router.get(
    "/{order_id}",
    response_model=SalesOrderResponse
)
def get_sales_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    order = db.execute(
        select(SalesOrder)
        .options(selectinload(SalesOrder.items))
        .where(SalesOrder.id == order_id)
    ).scalar_one_or_none()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Sales order not found"
        )

    return order


# ==========================================
# CONFIRM SALES ORDER
# ALL AUTHENTICATED ROLES
# ==========================================

@router.patch(
    "/{order_id}/confirm",
    response_model=SalesOrderResponse
)
def confirm_sales_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    try:
        order = db.execute(
            select(SalesOrder)
            .where(SalesOrder.id == order_id)
            .with_for_update()
        ).scalar_one_or_none()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Sales order not found"
            )

        if order.status != "DRAFT":
            raise HTTPException(
                status_code=400,
                detail="Only draft sales orders can be confirmed"
            )

        items = db.execute(
            select(SalesOrderItem)
            .where(
                SalesOrderItem.sales_order_id == order_id
            )
            .order_by(SalesOrderItem.product_id)
            .with_for_update()
        ).scalars().all()

        product_ids = [item.product_id for item in items]

        products = db.execute(
            select(Product)
            .where(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
        ).scalars().all()

        product_map = {
            product.id: product
            for product in products
        }

        if len(product_map) != len(product_ids):
            raise HTTPException(
                status_code=404,
                detail="One or more products were not found"
            )

        # Validate all stock before deducting anything.
        for item in items:
            product = product_map[item.product_id]

            if product.quantity < item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for product {product.id}. "
                        f"Available: {product.quantity}, "
                        f"Requested: {item.quantity}"
                    )
                )

        # Deduct stock and record each movement.
        for item in items:
            product = product_map[item.product_id]

            previous_quantity = product.quantity
            new_quantity = previous_quantity - item.quantity

            product.quantity = new_quantity

            db.add(
                StockMovement(
                    product_id=product.id,
                    movement_type="STOCK_OUT",
                    quantity_change=-item.quantity,
                    previous_quantity=previous_quantity,
                    new_quantity=new_quantity,
                    notes=f"Sales order #{order_id} confirmed"
                )
            )

        order.status = "CONFIRMED"

        db.commit()

        return db.execute(
            select(SalesOrder)
            .options(selectinload(SalesOrder.items))
            .where(SalesOrder.id == order_id)
        ).scalar_one()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not confirm sales order"
        )


# ==========================================
# FULFILL SALES ORDER
# ALL AUTHENTICATED ROLES
# ==========================================

@router.patch(
    "/{order_id}/fulfill",
    response_model=SalesOrderResponse
)
def fulfill_sales_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    try:
        order = db.execute(
            select(SalesOrder)
            .where(SalesOrder.id == order_id)
            .with_for_update()
        ).scalar_one_or_none()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Sales order not found"
            )

        if order.status != "CONFIRMED":
            raise HTTPException(
                status_code=400,
                detail="Only confirmed sales orders can be fulfilled"
            )

        order.status = "FULFILLED"

        db.commit()

        return db.execute(
            select(SalesOrder)
            .options(selectinload(SalesOrder.items))
            .where(SalesOrder.id == order_id)
        ).scalar_one()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not fulfill sales order"
        )


# ==========================================
# CANCEL SALES ORDER
# ADMIN AND MANAGER ONLY
# ==========================================

@router.patch(
    "/{order_id}/cancel",
    response_model=SalesOrderResponse
)
def cancel_sales_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER"))
):
    try:
        order = db.execute(
            select(SalesOrder)
            .where(SalesOrder.id == order_id)
            .with_for_update()
        ).scalar_one_or_none()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Sales order not found"
            )

        if order.status not in ("DRAFT", "CONFIRMED"):
            raise HTTPException(
                status_code=400,
                detail="Only draft or confirmed orders can be cancelled"
            )

        if order.status == "CONFIRMED":

            items = db.execute(
                select(SalesOrderItem)
                .where(
                    SalesOrderItem.sales_order_id == order_id
                )
                .order_by(SalesOrderItem.product_id)
                .with_for_update()
            ).scalars().all()

            product_ids = [item.product_id for item in items]

            products = db.execute(
                select(Product)
                .where(Product.id.in_(product_ids))
                .order_by(Product.id)
                .with_for_update()
            ).scalars().all()

            product_map = {
                product.id: product
                for product in products
            }

            if len(product_map) != len(product_ids):
                raise HTTPException(
                    status_code=404,
                    detail="One or more products were not found"
                )

            for item in items:
                product = product_map[item.product_id]

                previous_quantity = product.quantity
                new_quantity = previous_quantity + item.quantity

                product.quantity = new_quantity

                db.add(
                    StockMovement(
                        product_id=product.id,
                        movement_type="STOCK_IN",
                        quantity_change=item.quantity,
                        previous_quantity=previous_quantity,
                        new_quantity=new_quantity,
                        notes=f"Cancellation of sales order #{order_id}"
                    )
                )

        order.status = "CANCELLED"

        db.commit()

        return db.execute(
            select(SalesOrder)
            .options(selectinload(SalesOrder.items))
            .where(SalesOrder.id == order_id)
        ).scalar_one()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not cancel sales order"
        )
