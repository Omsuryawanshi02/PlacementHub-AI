from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.ai.analyzer import analyze_job_description
from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import (
    Application,
    ApplicationStatus,
    ApplicationStatusHistory,
    InterviewEvent,
    Opportunity,
    User,
    UserRole,
)
from app.schemas.application import StatusHistoryResponse
from app.schemas.dashboard import (
    AdminDashboardResponse,
    JDAnalyzeRequest,
    JDAnalyzeResponse,
    OfficerDashboardResponse,
    OpportunityPipelineItem,
    StageCount,
    StudentDashboardResponse,
)
from app.schemas.opportunity import OpportunityResponse

router = APIRouter(tags=["Dashboard & AI"])


def _ensure_tz(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@router.get("/dashboard/student", response_model=StudentDashboardResponse)
def student_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
):
    my_apps = (
        db.scalars(
            select(Application)
            .options(
                joinedload(Application.status_history).joinedload(
                    ApplicationStatusHistory.actor
                ),
                joinedload(Application.interviews),
            )
            .where(Application.student_id == current_user.id)
        )
        .unique()
        .all()
    )

    active_statuses = {
        ApplicationStatus.APPLIED,
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.ASSESSMENT,
        ApplicationStatus.INTERVIEW,
    }
    now = datetime.now(timezone.utc)

    upcoming_assessments = sum(
        1 for a in my_apps if a.status == ApplicationStatus.ASSESSMENT
    )
    upcoming_interviews = sum(
        1
        for a in my_apps
        for ev in a.interviews
        if _ensure_tz(ev.scheduled_at) >= now
    )

    all_history = sorted(
        [h for a in my_apps for h in a.status_history],
        key=lambda h: h.created_at,
        reverse=True,
    )[:6]

    recent_activity = [
        StatusHistoryResponse(
            id=h.id,
            application_id=h.application_id,
            previous_status=h.previous_status,
            new_status=h.new_status,
            changed_by=h.changed_by,
            changed_by_name=h.actor.full_name if h.actor else None,
            remarks=h.remarks,
            created_at=h.created_at,
        )
        for h in all_history
    ]

    applied_opp_ids = {a.opportunity_id for a in my_apps}
    open_opps = (
        db.scalars(
            select(Opportunity)
            .options(joinedload(Opportunity.company))
            .where(
                Opportunity.is_active.is_(True),
                Opportunity.application_deadline > now,
            )
            .order_by(Opportunity.application_deadline.asc())
        )
        .unique()
        .all()
    )
    recommended = [
        OpportunityResponse.model_validate(o)
        for o in open_opps
        if o.id not in applied_opp_ids
    ][:4]

    return StudentDashboardResponse(
        total_applications=len(my_apps),
        active_applications=sum(1 for a in my_apps if a.status in active_statuses),
        upcoming_assessments=upcoming_assessments,
        upcoming_interviews=upcoming_interviews,
        selected_applications=sum(
            1 for a in my_apps if a.status == ApplicationStatus.SELECTED
        ),
        rejected_applications=sum(
            1 for a in my_apps if a.status == ApplicationStatus.REJECTED
        ),
        recent_activity=recent_activity,
        recommended_opportunities=recommended,
    )


@router.get("/dashboard/officer", response_model=OfficerDashboardResponse)
def officer_dashboard(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    now = datetime.now(timezone.utc)
    opps = db.scalars(select(Opportunity).order_by(Opportunity.created_at.desc())).all()
    apps = db.scalars(select(Application)).all()

    active_drives = sum(
        1 for o in opps if o.is_active and _ensure_tz(o.application_deadline) > now
    )
    shortlisted = sum(
        1
        for a in apps
        if a.status
        in {
            ApplicationStatus.SHORTLISTED,
            ApplicationStatus.ASSESSMENT,
            ApplicationStatus.INTERVIEW,
        }
    )
    selected = sum(1 for a in apps if a.status == ApplicationStatus.SELECTED)

    stage_breakdown = [
        StageCount(
            stage=stage,
            count=sum(1 for a in apps if a.status == stage),
        )
        for stage in ApplicationStatus
    ]

    pipeline: list[OpportunityPipelineItem] = []
    for o in opps[:5]:
        opp_apps = [a for a in apps if a.opportunity_id == o.id]
        pipeline.append(
            OpportunityPipelineItem(
                title=o.title[:22] + "..." if len(o.title) > 22 else o.title,
                applicants=len(opp_apps),
                selected=sum(
                    1 for a in opp_apps if a.status == ApplicationStatus.SELECTED
                ),
            )
        )

    return OfficerDashboardResponse(
        total_opportunities=len(opps),
        total_applications=len(apps),
        active_drives=active_drives,
        shortlisted_students=shortlisted,
        selected_students=selected,
        stage_breakdown=stage_breakdown,
        opportunity_pipeline=pipeline,
    )


@router.get("/dashboard/admin", response_model=AdminDashboardResponse)
def admin_dashboard(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    users = db.scalars(select(User)).all()
    total_opps = db.scalar(select(func.count(Opportunity.id))) or 0
    total_apps = db.scalar(select(func.count(Application.id))) or 0

    return AdminDashboardResponse(
        total_users=len(users),
        active_users=sum(1 for u in users if u.is_active),
        students_count=sum(1 for u in users if u.role == UserRole.STUDENT),
        officers_count=sum(1 for u in users if u.role == UserRole.PLACEMENT_OFFICER),
        admins_count=sum(1 for u in users if u.role == UserRole.ADMIN),
        total_opportunities=int(total_opps),
        total_applications=int(total_apps),
    )


@router.post("/ai/analyze-jd", response_model=JDAnalyzeResponse)
async def analyze_jd_endpoint(
    payload: JDAnalyzeRequest,
    _: User = Depends(get_current_user),
):
    return await analyze_job_description(payload.text)
