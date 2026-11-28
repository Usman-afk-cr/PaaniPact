
from typing import Literal

from pydantic import BaseModel, Field


class BookingCreate(BaseModel):
    slot_id: int = Field(gt=0)


class BookingResponseRequest(BaseModel):
    decision: Literal["Confirmed", "Rejected"]
