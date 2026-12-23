import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models import Application, Company, CompanyOutreach, Opportunity, User, UserRole
from app.models.enums import JobType, WorkMode
from app.schemas.opportunity import (
    CompanyCreateRequest,
    CompanyResponse,
    OpportunityCreateRequest,
    OpportunityResponse,
    OpportunityUpdateRequest,
    OutreachCreateRequest,
    OutreachResponse,
)

router = APIRouter(tags=["Opportunities & Companies"])


def _to_opp_response(opp: Opportunity, db: Session) -> OpportunityResponse:
    count = (
        db.scalar(
            select(func.count(Application.id)).where(
                Application.opportunity_id == opp.id
            )
        )
        or 0
    )
    data = OpportunityResponse.model_validate(opp)
    data.applicant_count = int(count)
    return data


@router.get("/opportunities", response_model=list[OpportunityResponse])
def list_opportunities(
    search: str | None = Query(default=None),
    work_mode: WorkMode | None = Query(default=None),
    job_type: JobType | None = Query(default=None),
    category: str | None = Query(default=None),
    active_only: bool = Query(default=False),
    sort_by: str = Query(default="newest"),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Opportunity).options(joinedload(Opportunity.company))
    if active_only:
        stmt = stmt.where(Opportunity.is_active.is_(True))
    if work_mode:
        stmt = stmt.where(Opportunity.work_mode == work_mode)
    if job_type:
        stmt = stmt.where(Opportunity.job_type == job_type)
    if category:
        stmt = stmt.where(Opportunity.category == category)
    if search:
        like = f"%{search.strip()}%"
        stmt = stmt.join(Opportunity.company).where(
            or_(
                Opportunity.title.ilike(like),
                Opportunity.location.ilike(like),
                Company.name.ilike(like),
            )
        )

    if sort_by == "deadline":
        stmt = stmt.order_by(Opportunity.application_deadline.asc())
    elif sort_by == "cgpa":
        stmt = stmt.order_by(Opportunity.minimum_cgpa.asc().nulls_last())
    else:
        stmt = stmt.order_by(Opportunity.created_at.desc())

    opps = db.scalars(stmt.offset(skip).limit(limit)).unique().all()
    return [_to_opp_response(o, db) for o in opps]


@router.get("/opportunities/{opportunity_id}", response_model=OpportunityResponse)
def get_opportunity(opportunity_id: uuid.UUID, db: Session = Depends(get_db)):
    opp = db.scalar(
        select(Opportunity)
        .options(joinedload(Opportunity.company))
        .where(Opportunity.id == opportunity_id)
    )
    if not opp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Opportunity not found.",
        )
    return _to_opp_response(opp, db)


@router.post(
    "/opportunities",
    response_model=OpportunityResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_opportunity(
    payload: OpportunityCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)
    ),
):
    company = db.get(Company, payload.company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found.",
        )
    opp = Opportunity(
        **payload.model_dump(),
        created_by=current_user.id,
    )
    db.add(opp)
    db.commit()
    db.refresh(opp)
    opp = db.scalar(
        select(Opportunity)
        .options(joinedload(Opportunity.company))
        .where(Opportunity.id == opp.id)
    )
    return _to_opp_response(opp, db)


@router.patch("/opportunities/{opportunity_id}", response_model=OpportunityResponse)
def update_opportunity(
    opportunity_id: uuid.UUID,
    payload: OpportunityUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    opp = db.get(Opportunity, opportunity_id)
    if not opp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Opportunity not found.",
        )
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(opp, k, v)
    db.commit()
    opp = db.scalar(
        select(Opportunity)
        .options(joinedload(Opportunity.company))
        .where(Opportunity.id == opportunity_id)
    )
    return _to_opp_response(opp, db)


@router.delete("/opportunities/{opportunity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_opportunity(
    opportunity_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    opp = db.get(Opportunity, opportunity_id)
    if not opp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Opportunity not found.",
        )
    db.delete(opp)
    db.commit()


@router.get("/companies", response_model=list[CompanyResponse])
def list_companies(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.scalars(select(Company).order_by(Company.name.asc())).all()


@router.post(
    "/companies",
    response_model=CompanyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_company(
    payload: CompanyCreateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    exists = db.scalar(
        select(Company).where(func.lower(Company.name) == payload.name.strip().lower())
    )
    if exists:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A company with this name already exists.",
        )
    company = Company(**payload.model_dump())
    db.add(company)
    db.commit()
    db.refresh(company)
    return company


@router.get("/outreach", response_model=list[OutreachResponse])
def list_outreach(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)),
):
    rows = (
        db.scalars(
            select(CompanyOutreach)
            .options(joinedload(CompanyOutreach.company))
            .order_by(CompanyOutreach.created_at.desc())
        )
        .unique()
        .all()
    )
    return [
        OutreachResponse(
            id=r.id,
            company_id=r.company_id,
            company_name=r.company.name,
            contact_email=r.contact_email,
            channel=r.channel,
            subject=r.subject,
            message=r.message,
            sent_by=r.sent_by,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post(
    "/outreach",
    response_model=OutreachResponse,
    status_code=status.HTTP_201_CREATED,
)
def send_outreach(
    payload: OutreachCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.PLACEMENT_OFFICER, UserRole.ADMIN)
    ),
):
    company = db.get(Company, payload.company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found.",
        )
    row = CompanyOutreach(
        company_id=company.id,
        sent_by=current_user.id,
        contact_email=payload.contact_email,
        channel=payload.channel,
        subject=payload.subject,
        message=payload.message,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return OutreachResponse(
        id=row.id,
        company_id=row.company_id,
        company_name=company.name,
        contact_email=row.contact_email,
        channel=row.channel,
        subject=row.subject,
        message=row.message,
        sent_by=row.sent_by,
        created_at=row.created_at,
    )
