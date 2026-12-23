from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import (
    Application,
    ApplicationStatus,
    ApplicationStatusHistory,
    Opportunity,
    User,
    UserRole,
    VALID_STATUS_TRANSITIONS,
)
from app.schemas.application import (
    ApplicationCreateRequest,
    ApplicationResponse,
    ApplicationStatusUpdateRequest,
    StatusHistoryResponse,
)

router = APIRouter(tags=["Applications"])


def _ensure_tz(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _hydrate_application(app: Application) -> ApplicationResponse:
    res = ApplicationResponse.model_validate(app)
    res.status_history = [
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
        for h in app.status_history
    ]
    return res


def _load_application(db: Session, application_id: uuid.UUID) -> Application | None:
    return db.scalar(
        select(Application)
        .options(
            joinedload(Application.student),
            joinedload(Application.opportunity).joinedload(Opportunity.company),
            joinedload(Application.status_history).joinedload(
                ApplicationStatusHistory.actor
            ),
            joinedload(Application.interviews),
        )
        .where(Application.id == application_id)
    )


@router.post(
    "/applications",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def apply_to_opportunity(
    payload: ApplicationCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
):
    opp = db.get(Opportunity, payload.opportunity_id)
    if not opp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Opportunity not found.",
        )
    if not opp.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This opportunity is no longer active.",
        )
    if _ensure_tz(opp.application_deadline) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The application deadline has passed.",
        )
    if opp.minimum_cgpa is not None:
        student_cgpa = current_user.cgpa or 0.0
        if student_cgpa < opp.minimum_cgpa:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Minimum CGPA of {opp.minimum_cgpa:.1f} is required.",
            )

    existing = db.scalar(
        select(Application).where(
            Application.student_id == current_user.id,
            Application.opportunity_id == opp.id,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already applied for this opportunity.",
        )

    app = Application(
        student_id=current_user.id,
        opportunity_id=opp.id,
        status=ApplicationStatus.APPLIED,
    )
    db.add(app)
    db.flush()

    history = ApplicationStatusHistory(
        application_id=app.id,
        previous_status=None,
        new_status=ApplicationStatus.APPLIED,
        changed_by=current_user.id,
        remarks="Application submitted.",
    )
    db.add(history)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already applied for this opportunity.",
        )

    loaded = _load_application(db, app.id)
    return _hydrate_application(loaded)


@router.get("/applications/me", response_model=list[ApplicationResponse])
def list_my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
):
    apps = (
        db.scalars(
            select(Application)
            .options(
                joinedload(Application.student),
                joinedload(Application.opportunity).joinedload(Opportunity.company),
                joinedload(Application.status_history).joinedload(
                    ApplicationStatusHistory.actor
                ),
                joinedload(Application.interviews),
            )
            .where(Application.student_id == current_user.id)
            .order_by(Application.updated_at.desc())
        )
        .unique()
        .all()
    )
    return [_hydrate_application(a) for a in apps]


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = _load_application(db, application_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    if (
        current_user.role == UserRole.STUDENT
        and app.student_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot access another student's application.",
        )
    return _hydrate_application(app)


@router.patch(
    "/applications/{application_id}/status",
    response_model=ApplicationResponse,
)
def update_application_status(
    application_id: uuid.UUID,
    payload: ApplicationStatusUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)
    ),
):
    app = db.get(Application, application_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )

    allowed = VALID_STATUS_TRANSITIONS.get(app.status, set())
    if payload.new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status transition from {app.status.value} to {payload.new_status.value}.",
        )

    previous = app.status
    app.status = payload.new_status
    history = ApplicationStatusHistory(
        application_id=app.id,
        previous_status=previous,
        new_status=payload.new_status,
        changed_by=current_user.id,
        remarks=payload.remarks,
    )
    db.add(history)
    db.commit()

    loaded = _load_application(db, app.id)
    return _hydrate_application(loaded)


@router.get("/applications", response_model=list[ApplicationResponse])
def list_all_applications(
    company_id: uuid.UUID | None = Query(default=None),
    opportunity_id: uuid.UUID | None = Query(default=None),
    status_filter: ApplicationStatus | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    stmt = select(Application).options(
        joinedload(Application.student),
        joinedload(Application.opportunity).joinedload(Opportunity.company),
        joinedload(Application.status_history).joinedload(
            ApplicationStatusHistory.actor
        ),
        joinedload(Application.interviews),
    )
    if opportunity_id:
        stmt = stmt.where(Application.opportunity_id == opportunity_id)
    if company_id:
        stmt = stmt.join(Application.opportunity).where(
            Opportunity.company_id == company_id
        )
    if status_filter:
        stmt = stmt.where(Application.status == status_filter)
    apps = db.scalars(stmt.order_by(Application.updated_at.desc())).unique().all()
    return [_hydrate_application(a) for a in apps]


@router.get(
    "/opportunities/{opportunity_id}/applications",
    response_model=list[ApplicationResponse],
)
def list_opportunity_applications(
    opportunity_id: uuid.UUID,
    status_filter: ApplicationStatus | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    stmt = (
        select(Application)
        .options(
            joinedload(Application.student),
            joinedload(Application.opportunity).joinedload(Opportunity.company),
            joinedload(Application.status_history).joinedload(
                ApplicationStatusHistory.actor
            ),
            joinedload(Application.interviews),
        )
        .where(Application.opportunity_id == opportunity_id)
    )
    if status_filter:
        stmt = stmt.where(Application.status == status_filter)
    apps = (
        db.scalars(stmt.order_by(Application.updated_at.desc())).unique().all()
    )
    return [_hydrate_application(a) for a in apps]
