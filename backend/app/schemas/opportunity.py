from datetime import datetime
import uuid
from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import JobType, OutreachChannel, WorkMode


class CompanyCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    website: str | None = Field(default=None, max_length=255)
    description: str | None = None
    industry: str | None = Field(default=None, max_length=120)


class CompanyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    website: str | None = None
    description: str | None = None
    industry: str | None = None
    created_at: datetime


class OpportunityCreateRequest(BaseModel):
    company_id: uuid.UUID
    title: str = Field(min_length=3, max_length=200)
    category: str = Field(default="Development & IT", min_length=2, max_length=120)
    job_type: JobType = JobType.FULL_TIME
    package_label: str | None = Field(default=None, max_length=100)
    description: str = Field(min_length=10)
    location: str | None = Field(default=None, max_length=150)
    work_mode: WorkMode = WorkMode.HYBRID
    required_skills: list[str] = Field(default_factory=list)
    eligibility_criteria: str = Field(min_length=3)
    minimum_cgpa: float | None = Field(default=None, ge=0.0, le=10.0)
    application_deadline: datetime
    is_active: bool = True


class OpportunityUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=120)
    job_type: JobType | None = None
    package_label: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, min_length=10)
    location: str | None = Field(default=None, max_length=150)
    work_mode: WorkMode | None = None
    required_skills: list[str] | None = None
    eligibility_criteria: str | None = Field(default=None, min_length=3)
    minimum_cgpa: float | None = Field(default=None, ge=0.0, le=10.0)
    application_deadline: datetime | None = None
    is_active: bool | None = None


class OpportunityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_id: uuid.UUID
    company: CompanyResponse | None = None
    created_by: uuid.UUID
    title: str
    category: str
    job_type: JobType
    package_label: str | None = None
    description: str
    location: str | None = None
    work_mode: WorkMode
    required_skills: list[str]
    eligibility_criteria: str
    minimum_cgpa: float | None = None
    application_deadline: datetime
    is_active: bool
    applicant_count: int = 0
    created_at: datetime
    updated_at: datetime


class OutreachCreateRequest(BaseModel):
    company_id: uuid.UUID
    contact_email: str = Field(min_length=3, max_length=255)
    channel: OutreachChannel = OutreachChannel.EMAIL
    subject: str = Field(min_length=2, max_length=255)
    message: str = Field(min_length=10)


class OutreachResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_id: uuid.UUID
    company_name: str
    contact_email: str
    channel: OutreachChannel
    subject: str
    message: str
    sent_by: uuid.UUID
    created_at: datetime
