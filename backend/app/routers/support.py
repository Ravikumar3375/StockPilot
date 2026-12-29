from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.support_ticket import SupportTicket
from app.models.user import User
from app.schemas.support_ticket import (
    SupportTicketCreate,
    SupportTicketResponse,
    SupportTicketStatusUpdate,
)
from app.routers.auth import get_current_user, require_roles


router = APIRouter(
    prefix="/support",
    tags=["Contact Support"]
)


def ticket_response(ticket: SupportTicket, user: User):
    return {
        "id": ticket.id,
        "user_id": ticket.user_id,
        "requester_name": user.name,
        "requester_email": user.email,
        "subject": ticket.subject,
        "category": ticket.category,
        "description": ticket.description,
        "priority": ticket.priority,
        "status": ticket.status,
        "created_at": ticket.created_at,
    }


# SUBMIT SUPPORT REQUEST
@router.post(
    "/",
    response_model=SupportTicketResponse,
    status_code=status.HTTP_201_CREATED
)
def create_support_ticket(
    data: SupportTicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ticket = SupportTicket(
        user_id=current_user.id,
        subject=data.subject.strip(),
        category=data.category,
        description=data.description.strip(),
        priority=data.priority,
        status="PENDING",
    )

    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    return ticket_response(ticket, current_user)


# GET SUPPORT REQUESTS
@router.get(
    "/",
    response_model=list[SupportTicketResponse]
)
def get_support_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = (
        db.query(SupportTicket, User)
        .join(User, SupportTicket.user_id == User.id)
    )

    if current_user.role != "ADMIN":
        query = query.filter(
            SupportTicket.user_id == current_user.id
        )

    results = query.order_by(
        SupportTicket.created_at.desc()
    ).all()

    return [
        ticket_response(ticket, user)
        for ticket, user in results
    ]


# UPDATE SUPPORT REQUEST STATUS (ADMIN ONLY)
@router.patch(
    "/{ticket_id}",
    response_model=SupportTicketResponse
)
def update_support_ticket_status(
    ticket_id: int,
    data: SupportTicketStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN"))
):
    ticket = db.get(SupportTicket, ticket_id)

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support request not found"
        )

    ticket.status = data.status

    db.commit()
    db.refresh(ticket)

    return ticket_response(ticket, ticket.user)