from datetime import date

from pydantic import BaseModel, Field


class AquaCropRunRequest(BaseModel):
    project_id: str = Field(
        min_length=1,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$"
    )


class AquaCropSimulationRequest(BaseModel):
    crop: str = Field(
        default="Wheat",
        min_length=1,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$"
    )

    soil_profile: str = Field(
        default="PaaniPact_Wheat",
        min_length=1,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$"
    )

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    simulation_start_date: date
    sowing_date: date
    simulation_end_date: date

    location_label: str = Field(
        default="Pakistan",
        min_length=2,
        max_length=80
    )
