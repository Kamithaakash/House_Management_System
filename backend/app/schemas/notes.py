from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class MemberNoteUpsert(BaseModel):
    model_config = ConfigDict(extra="forbid")

    note: str = Field(min_length=1, max_length=500)


class MemberNoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    target_user_id: int
    note: str
    updated_at: datetime
