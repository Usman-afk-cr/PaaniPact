from datetime import datetime
from pydantic import BaseModel, Field, model_validator


class AvailabilityCreate(BaseModel):
    tubewell_id: int = Field(gt=0)
    start_time: datetime
    end_time: datetime

    @model_validator(mode="after")
    def validate_times(self):
        if self.end_time <= self.start_time:
            raise ValueError("End time must be later than start time")
        return self


class AvailabilityUpdate(BaseModel):
    start_time: datetime
    end_time: datetime
    is_available: bool = True

    @model_validator(mode="after")
    def validate_times(self):
        if self.end_time <= self.start_time:
            raise ValueError("End time must be later than start time")
        return self