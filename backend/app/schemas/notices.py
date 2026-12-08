from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class HouseNoticeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=120)
    message: str = Field(min_length=1, max_length=1000)


class HouseNoticeUpdate(HouseNoticeCreate):
    pass


class HouseNoticeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    message: str
    created_at: datetime
    updated_at: datetime
