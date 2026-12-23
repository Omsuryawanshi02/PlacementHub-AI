from pydantic import BaseModel, Field

from app.models.enums import ApplicationStatus
from app.schemas.application import StatusHistoryResponse
from app.schemas.opportunity import OpportunityResponse


class StudentDashboardResponse(BaseModel):
    total_applications: int
    active_applications: int
    upcoming_assessments: int
    upcoming_interviews: int
    selected_applications: int
    rejected_applications: int
    recent_activity: list[StatusHistoryResponse]
    recommended_opportunities: list[OpportunityResponse]


class StageCount(BaseModel):
    stage: ApplicationStatus
    count: int


class OpportunityPipelineItem(BaseModel):
    title: str
    applicants: int
    selected: int


class OfficerDashboardResponse(BaseModel):
    total_opportunities: int
    total_applications: int
    active_drives: int
    shortlisted_students: int
    selected_students: int
    stage_breakdown: list[StageCount]
    opportunity_pipeline: list[OpportunityPipelineItem]


class AdminDashboardResponse(BaseModel):
    total_users: int
    active_users: int
    students_count: int
    officers_count: int
    admins_count: int
    total_opportunities: int
    total_applications: int


class JDAnalyzeRequest(BaseModel):
    text: str = Field(min_length=20, max_length=20000)


class JDAnalyzeResponse(BaseModel):
    role: str
    required_skills: list[str]
    qualifications: list[str]
    experience_level: str
    responsibilities: list[str]
    ai_generated: bool = True
    disclaimer: str = "AI-generated output — subject to verification."
