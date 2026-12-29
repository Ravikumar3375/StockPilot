from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


SupportCategory = Literal[
    "TECHNICAL ISSUE",
    "ACCOUNT",
    "INVENTORY",
    "ORDERS",
    "OTHER"
]

SupportPriority = Literal["LOW", "MEDIUM", "HIGH"]

SupportStatus = Literal["PENDING", "IN_PROGRESS", "RESOLVED"]


class SupportTicketCreate(BaseModel):
    subject: str = Field(min_length=3, max_length=150)
    category: SupportCategory
    description: str = Field(min_length=10, max_length=3000)
    priority: SupportPriority = "MEDIUM"


class SupportTicketStatusUpdate(BaseModel):
    status: SupportStatus


class SupportTicketResponse(BaseModel):
    id: int
    user_id: int
    requester_name: str
    requester_email: str
    subject: str
    category: str
    description: str
    priority: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)