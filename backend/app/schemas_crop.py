from datetime import date

from decimal import Decimal
from pydantic import BaseModel, Field, model_validator


class FarmerCropProfileCreate(BaseModel):
    crop_name: str = Field(
        min_length=2,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$"
    )

    soil_profile: str = Field(
        min_length=2,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$"
    )

    field_area_ha: Decimal = Field(
        gt=0,
        le=100000
    )

    latitude: Decimal = Field(ge=-90, le=90)
    longitude: Decimal = Field(ge=-180, le=180)

    location_label: str = Field(
        min_length=2,
        max_length=80
    )

    sowing_date: date
    simulation_start_date: date
    simulation_end_date: date

    @model_validator(mode="after")
    def validate_dates(self):
        if self.simulation_start_date > self.sowing_date:
            raise ValueError(
                "Simulation start date cannot be after sowing date"
            )

        if self.sowing_date > self.simulation_end_date:
            raise ValueError(
                "Sowing date cannot be after simulation end date"
            )

        duration = (
            self.simulation_end_date - self.simulation_start_date
        ).days

        if duration < 30 or duration > 730:
            raise ValueError(
                "Simulation duration must be between 30 and 730 days"
            )

        return self


class FarmerCropProfileUpdate(FarmerCropProfileCreate):
    pass