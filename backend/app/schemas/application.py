from datetime import datetime
import uuid
from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ApplicationStatus, InterviewMode
from app.schemas.auth import UserResponse
from app.schemas.opportunity import OpportunityResponse


class ApplicationCreateRequest(BaseModel):
    opportunity_id: uuid.UUID


class ApplicationStatusUpdateRequest(BaseModel):
    new_status: ApplicationStatus
    remarks: str | None = Field(default=None, max_length=500)


class InterviewCreateRequest(BaseModel):
    round_name: str = Field(min_length=2, max_length=180)
    scheduled_at: datetime
    mode: InterviewMode = InterviewMode.ONLINE
    meeting_details: str | None = Field(default=None, max_length=500)
    remarks: str | None = None


class InterviewUpdateRequest(BaseModel):
    round_name: str | None = Field(default=None, min_length=2, max_length=180)
    scheduled_at: datetime | None = None
    mode: InterviewMode | None = None
    meeting_details: str | None = Field(default=None, max_length=500)
    remarks: str | None = None


class StatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    previous_status: ApplicationStatus | None = None
    new_status: ApplicationStatus
    changed_by: uuid.UUID
    changed_by_name: str | None = None
    remarks: str | None = None
    created_at: datetime


class InterviewEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    round_name: str
    scheduled_at: datetime
    mode: InterviewMode
    meeting_details: str | None = None
    remarks: str | None = None
    created_at: datetime


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_id: uuid.UUID
    student: UserResponse | None = None
    opportunity_id: uuid.UUID
    opportunity: OpportunityResponse | None = None
    status: ApplicationStatus
    applied_at: datetime
    updated_at: datetime
    status_history: list[StatusHistoryResponse] = Field(default_factory=list)
    interviews: list[InterviewEventResponse] = Field(default_factory=list)
