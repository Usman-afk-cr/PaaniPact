
from decimal import Decimal
from pydantic import BaseModel, Field


class SharedSessionCreate(BaseModel):
    slot_id: int = Field(gt=0)
    session_title: str | None = Field(default=None, max_length=150)
    fixed_cost_total: Decimal = Field(default=Decimal("0"), ge=0)
    variable_cost_total: Decimal = Field(default=Decimal("0"), ge=0)
    max_participants: int = Field(default=10, ge=1, le=100)


class SharedSessionJoin(BaseModel):
    requested_minutes: Decimal = Field(gt=0)
    crop_profile_id: int | None = Field(default=None, gt=0)


class SharedSessionResponse(BaseModel):
    session_id: int
    slot_id: int
    owner_id: int
    session_title: str | None
    fixed_cost_total: Decimal
    variable_cost_total: Decimal
    max_participants: int
    session_status: str
    participant_count: int | None = None
