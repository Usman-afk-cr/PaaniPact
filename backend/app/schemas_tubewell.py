
from pydantic import BaseModel, Field
from decimal import Decimal


class TubewellCreate(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    address: str = Field(min_length=3, max_length=300)

    latitude: Decimal = Field(ge=-90, le=90)
    longitude: Decimal = Field(ge=-180, le=180)

    hourly_rate: Decimal = Field(gt=0, le=99999999.99)


class TubewellUpdate(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    address: str = Field(min_length=3, max_length=300)

    latitude: Decimal = Field(ge=-90, le=90)
    longitude: Decimal = Field(ge=-180, le=180)

    hourly_rate: Decimal = Field(gt=0, le=99999999.99)
