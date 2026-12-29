
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class CustomerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)

    email: EmailStr

    phone: str | None = Field(
        default=None,
        max_length=30
    )

    address: str | None = Field(
        default=None,
        max_length=300
    )


class CustomerResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: str | None
    address: str | None

    model_config = ConfigDict(from_attributes=True)
