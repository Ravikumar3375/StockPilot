
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.connection import get_db
from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryResponse
from app.routers.auth import require_roles

router = APIRouter(prefix="/categories", tags=["Categories"])


# ADMIN only: Create category
@router.post(
    "/",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED
)
def create_category(
    category: CategoryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    new_category = Category(**category.model_dump())
    db.add(new_category)

    try:
        db.commit()
        db.refresh(new_category)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Category already exists")

    return new_category


# ADMIN, MANAGER, STAFF: View all categories
@router.get("/", response_model=list[CategoryResponse])
def get_categories(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER", "STAFF"))
):
    return db.query(Category).order_by(Category.id).all()


# ADMIN, MANAGER, STAFF: View one category
@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "MANAGER", "STAFF"))
):
    category = db.query(Category).filter(Category.id == category_id).first()

    if not category:
        raise HTTPException(404, "Category not found")

    return category


# ADMIN only: Update category
@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    data: CategoryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    category = db.query(Category).filter(Category.id == category_id).first()

    if not category:
        raise HTTPException(404, "Category not found")

    for field, value in data.model_dump().items():
        setattr(category, field, value)

    try:
        db.commit()
        db.refresh(category)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Category name already exists")

    return category


# ADMIN only: Delete category
@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    category = db.query(Category).filter(Category.id == category_id).first()

    if not category:
        raise HTTPException(404, "Category not found")

    db.delete(category)
    db.commit()

    return None
