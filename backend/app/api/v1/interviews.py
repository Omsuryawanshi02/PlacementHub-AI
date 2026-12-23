import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Application, InterviewEvent, User, UserRole
from app.schemas.application import (
    InterviewCreateRequest,
    InterviewEventResponse,
    InterviewUpdateRequest,
)

router = APIRouter(tags=["Interview Management"])


@router.post(
    "/applications/{application_id}/interviews",
    response_model=InterviewEventResponse,
    status_code=status.HTTP_201_CREATED,
)
def schedule_interview(
    application_id: uuid.UUID,
    payload: InterviewCreateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    app = db.get(Application, application_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    event = InterviewEvent(application_id=app.id, **payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get(
    "/applications/{application_id}/interviews",
    response_model=list[InterviewEventResponse],
)
def list_application_interviews(
    application_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = db.get(Application, application_id)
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
            detail="You cannot view another student's interviews.",
        )
    return db.scalars(
        select(InterviewEvent)
        .where(InterviewEvent.application_id == application_id)
        .order_by(InterviewEvent.scheduled_at.asc())
    ).all()


@router.patch("/interviews/{interview_id}", response_model=InterviewEventResponse)
def update_interview(
    interview_id: uuid.UUID,
    payload: InterviewUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    event = db.get(InterviewEvent, interview_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview event not found.",
        )
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(event, k, v)
    db.commit()
    db.refresh(event)
    return event
