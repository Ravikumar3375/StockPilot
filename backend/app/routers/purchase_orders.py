
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database.connection import get_db
from app.models.supplier import Supplier
from app.models.product import Product
from app.models.stock_movement import StockMovement
from app.models.purchase_order import (
    PurchaseOrder,
    PurchaseOrderItem
)
from app.schemas.purchase_order import (
    PurchaseOrderCreate,
    PurchaseOrderResponse,
    PurchaseOrderStatusUpdate,
    ReceivePurchaseOrderRequest
)
from app.routers.auth import require_roles


router = APIRouter(
    prefix="/purchase-orders",
    tags=["Purchase Order Management"]
)


# ==========================================
# CREATE PURCHASE ORDER
# ADMIN AND MANAGER ONLY
# ==========================================

@router.post(
    "/",
    response_model=PurchaseOrderResponse,
    status_code=status.HTTP_201_CREATED
)
def create_purchase_order(
    data: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER"))
):
    supplier = db.get(Supplier, data.supplier_id)

    if not supplier:
        raise HTTPException(
            status_code=404,
            detail="Supplier not found"
        )

    product_ids = [item.product_id for item in data.items]

    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate products are not allowed in one purchase order"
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

    purchase_order = PurchaseOrder(
        supplier_id=data.supplier_id,
        status="DRAFT"
    )

    for item in data.items:
        purchase_order.items.append(
            PurchaseOrderItem(
                product_id=item.product_id,
                ordered_quantity=item.ordered_quantity,
                received_quantity=0,
                unit_cost=item.unit_cost
            )
        )

    db.add(purchase_order)

    try:
        db.commit()

        return db.execute(
            select(PurchaseOrder)
            .options(selectinload(PurchaseOrder.items))
            .where(PurchaseOrder.id == purchase_order.id)
        ).scalar_one()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create purchase order due to a database conflict"
        )


# ==========================================
# GET ALL PURCHASE ORDERS
# ALL AUTHENTICATED ROLES
# ==========================================

@router.get(
    "/",
    response_model=list[PurchaseOrderResponse]
)
def get_purchase_orders(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    orders = db.execute(
        select(PurchaseOrder)
        .options(selectinload(PurchaseOrder.items))
        .order_by(PurchaseOrder.id.desc())
    ).scalars().all()

    return orders


# ==========================================
# GET PURCHASE ORDER BY ID
# ALL AUTHENTICATED ROLES
# ==========================================

@router.get(
    "/{order_id}",
    response_model=PurchaseOrderResponse
)
def get_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "MANAGER", "STAFF")
    )
):
    order = db.execute(
        select(PurchaseOrder)
        .options(selectinload(PurchaseOrder.items))
        .where(PurchaseOrder.id == order_id)
    ).scalar_one_or_none()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Purchase order not found"
        )

    return order


# ==========================================
# UPDATE PURCHASE ORDER STATUS
# ADMIN AND MANAGER ONLY
# ==========================================

@router.patch(
    "/{order_id}/status",
    response_model=PurchaseOrderResponse
)
def update_purchase_order_status(
    order_id: int,
    data: PurchaseOrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER"))
):
    order = db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == order_id)
        .with_for_update()
    ).scalar_one_or_none()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Purchase order not found"
        )

    if order.status != "DRAFT":
        raise HTTPException(
            status_code=400,
            detail="Only draft purchase orders can be confirmed or cancelled"
        )

    order.status = data.status

    try:
        db.commit()

        return db.execute(
            select(PurchaseOrder)
            .options(selectinload(PurchaseOrder.items))
            .where(PurchaseOrder.id == order_id)
        ).scalar_one()

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update purchase order status"
        )


# ==========================================
# RECEIVE PURCHASE ORDER ITEMS
# ADMIN AND MANAGER ONLY
# ==========================================

@router.post(
    "/{order_id}/receive",
    response_model=PurchaseOrderResponse
)
def receive_purchase_order(
    order_id: int,
    data: ReceivePurchaseOrderRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER"))
):
    try:
        # Lock purchase order to prevent concurrent receiving.
        order = db.execute(
            select(PurchaseOrder)
            .where(PurchaseOrder.id == order_id)
            .with_for_update()
        ).scalar_one_or_none()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Purchase order not found"
            )

        if order.status not in ("ORDERED", "PARTIALLY_RECEIVED"):
            raise HTTPException(
                status_code=400,
                detail="Only ordered or partially received orders can receive stock"
            )

        product_ids = [
            item.product_id for item in data.items
        ]

        if len(product_ids) != len(set(product_ids)):
            raise HTTPException(
                status_code=400,
                detail="Duplicate products are not allowed in one receiving request"
            )

        # Lock order items.
        order_items = db.execute(
            select(PurchaseOrderItem)
            .where(
                PurchaseOrderItem.purchase_order_id == order_id,
                PurchaseOrderItem.product_id.in_(product_ids)
            )
            .with_for_update()
        ).scalars().all()

        item_map = {
            item.product_id: item
            for item in order_items
        }

        if len(item_map) != len(product_ids):
            raise HTTPException(
                status_code=400,
                detail="One or more products do not belong to this purchase order"
            )

        # Validate all quantities before changing stock.
        for received in data.items:
            order_item = item_map[received.product_id]

            remaining = (
                order_item.ordered_quantity
                - order_item.received_quantity
            )

            if received.quantity > remaining:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Received quantity exceeds remaining quantity "
                        f"for product {received.product_id}. "
                        f"Remaining: {remaining}"
                    )
                )

        # Lock products in sorted order to reduce deadlock risk.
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

        # Update stock and record movement history.
        for received in data.items:
            order_item = item_map[received.product_id]
            product = product_map[received.product_id]

            previous_quantity = product.quantity
            new_quantity = previous_quantity + received.quantity

            product.quantity = new_quantity

            order_item.received_quantity += received.quantity

            movement = StockMovement(
                product_id=product.id,
                movement_type="STOCK_IN",
                quantity_change=received.quantity,
                previous_quantity=previous_quantity,
                new_quantity=new_quantity,
                notes=f"Received from purchase order #{order_id}"
            )

            db.add(movement)

        # Determine final purchase order status.
        all_received = all(
            item.received_quantity == item.ordered_quantity
            for item in order.items
        )

        order.status = (
            "RECEIVED"
            if all_received
            else "PARTIALLY_RECEIVED"
        )

        db.commit()

        return db.execute(
            select(PurchaseOrder)
            .options(selectinload(PurchaseOrder.items))
            .where(PurchaseOrder.id == order_id)
        ).scalar_one()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not process purchase order receiving"
        )
