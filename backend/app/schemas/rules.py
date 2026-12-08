from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class HouseRuleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1, max_length=2000)
    sort_order: int = Field(default=0, ge=0, le=1000)


class HouseRuleUpdate(HouseRuleCreate):
    pass


class HouseRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    sort_order: int
    created_at: datetime
    updated_at: datetime
