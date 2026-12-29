
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.schemas.user import UserResponse, UserAdminUpdate
from app.routers.auth import require_roles

router = APIRouter(
    prefix="/users",
    tags=["User Management"]
)


# ==========================================
# GET ALL USERS - ADMIN ONLY
# ==========================================

@router.get("/", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return db.query(User).order_by(User.id).all()


# ==========================================
# GET USER BY ID - ADMIN ONLY
# ==========================================

@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


# ==========================================
# UPDATE USER ROLE / ACTIVE STATUS - ADMIN ONLY
# ==========================================

@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    data: UserAdminUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No update fields provided"
        )

    # Prevent an admin from locking themselves out.
    if user.id == current_user.id:
        if updates.get("is_active") is False:
            raise HTTPException(
                status_code=400,
                detail="You cannot deactivate your own account"
            )

        if updates.get("role") not in (None, "ADMIN"):
            raise HTTPException(
                status_code=400,
                detail="You cannot remove your own ADMIN role"
            )

    for field, value in updates.items():
        setattr(user, field, value)

    db.commit()
    db.refresh(user)

    return user
