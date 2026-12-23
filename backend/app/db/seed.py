from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import (
    Application,
    ApplicationStatus,
    ApplicationStatusHistory,
    Company,
    CompanyOutreach,
    InterviewEvent,
    InterviewMode,
    JobType,
    Opportunity,
    OutreachChannel,
    User,
    UserRole,
    WorkMode,
)


def seed_database(db: Session) -> None:
    """Idempotent seed script creating synthetic demo data."""
    now = datetime.now(timezone.utc)

    # 1. Users (1 Admin, 1 Placement Officer, 5 Students)
    users_spec = [
        {
            "full_name": "Dr. Meera Deshmukh",
            "email": "admin@placementhub.edu",
            "password": "Admin@1234",
            "role": UserRole.ADMIN,
            "department": "Administration",
        },
        {
            "full_name": "Prof. Rajesh Kulkarni",
            "email": "officer@placementhub.edu",
            "password": "Officer@1234",
            "role": UserRole.PLACEMENT_OFFICER,
            "department": "Training & Placement Cell",
        },
        {
            "full_name": "Aarav Sharma",
            "email": "aarav.sharma@placementhub.edu",
            "password": "Student@1234",
            "role": UserRole.STUDENT,
            "department": "Computer Science",
            "graduation_year": 2027,
            "cgpa": 8.65,
        },
        {
            "full_name": "Diya Patel",
            "email": "diya.patel@placementhub.edu",
            "password": "Student@1234",
            "role": UserRole.STUDENT,
            "department": "Information Technology",
            "graduation_year": 2027,
            "cgpa": 9.10,
        },
        {
            "full_name": "Rohan Verma",
            "email": "rohan.verma@placementhub.edu",
            "password": "Student@1234",
            "role": UserRole.STUDENT,
            "department": "Electronics & Comm.",
            "graduation_year": 2027,
            "cgpa": 7.45,
        },
        {
            "full_name": "Ananya Iyer",
            "email": "ananya.iyer@placementhub.edu",
            "password": "Student@1234",
            "role": UserRole.STUDENT,
            "department": "Computer Science",
            "graduation_year": 2027,
            "cgpa": 8.92,
        },
        {
            "full_name": "Kabir Nair",
            "email": "kabir.nair@placementhub.edu",
            "password": "Student@1234",
            "role": UserRole.STUDENT,
            "department": "Mechanical Engineering",
            "graduation_year": 2027,
            "cgpa": 6.80,
        },
    ]

    users_by_email: dict[str, User] = {}
    for spec in users_spec:
        existing = db.scalar(select(User).where(User.email == spec["email"]))
        if not existing:
            existing = User(
                full_name=spec["full_name"],
                email=spec["email"],
                password_hash=hash_password(spec["password"]),
                role=spec["role"],
                department=spec.get("department"),
                graduation_year=spec.get("graduation_year"),
                cgpa=spec.get("cgpa"),
                is_active=True,
            )
            db.add(existing)
            db.flush()
        users_by_email[spec["email"]] = existing

    officer = users_by_email["officer@placementhub.edu"]

    # 2. Companies (3 fictional)
    companies_spec = [
        {
            "name": "NexaCloud Systems",
            "website": "https://nexacloud.example.com",
            "description": "Enterprise cloud infrastructure and developer tooling.",
            "industry": "Cloud & Infrastructure",
        },
        {
            "name": "FinPulse Analytics",
            "website": "https://finpulse.example.com",
            "description": "Real-time financial risk & data intelligence platform.",
            "industry": "FinTech",
        },
        {
            "name": "Veridian Robotics",
            "website": "https://veridian.example.com",
            "description": "Autonomous warehouse robotics and embedded AI systems.",
            "industry": "Robotics & AI",
        },
    ]

    companies_by_name: dict[str, Company] = {}
    for c_spec in companies_spec:
        existing_c = db.scalar(select(Company).where(Company.name == c_spec["name"]))
        if not existing_c:
            existing_c = Company(**c_spec)
            db.add(existing_c)
            db.flush()
        companies_by_name[c_spec["name"]] = existing_c

    # 3. Opportunities (5 fictional)
    opps_spec = [
        {
            "company": "NexaCloud Systems",
            "title": "Software Engineer - Backend (Python/FastAPI)",
            "category": "Development & IT",
            "job_type": JobType.FULL_TIME,
            "package_label": "14 LPA",
            "description": "Build resilient microservices in Python, FastAPI, and PostgreSQL.",
            "location": "Bengaluru",
            "work_mode": WorkMode.HYBRID,
            "required_skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "REST APIs"],
            "eligibility_criteria": "B.Tech CSE/IT/ECE with no active backlogs; min 7.5 CGPA.",
            "minimum_cgpa": 7.5,
            "application_deadline": now + timedelta(days=14),
            "is_active": True,
        },
        {
            "company": "FinPulse Analytics",
            "title": "Product Design & Frontend Intern",
            "category": "Design & Creative",
            "job_type": JobType.INTERNSHIP,
            "package_label": "₹45,000/month",
            "description": "Craft accessible data-heavy dashboards in React, TypeScript, and Tailwind CSS.",
            "location": "Pune",
            "work_mode": WorkMode.REMOTE,
            "required_skills": ["React", "TypeScript", "Tailwind CSS", "Figma", "Next.js"],
            "eligibility_criteria": "Open to all 2027 graduates; min 7.0 CGPA.",
            "minimum_cgpa": 7.0,
            "application_deadline": now + timedelta(days=9),
            "is_active": True,
        },
        {
            "company": "FinPulse Analytics",
            "title": "Data Analyst – Risk Modeling",
            "category": "Data & Analytics",
            "job_type": JobType.FULL_TIME,
            "package_label": "11.5 LPA",
            "description": "Analyze transaction streams and build SQL reporting pipelines.",
            "location": "Mumbai",
            "work_mode": WorkMode.ONSITE,
            "required_skills": ["SQL", "Python", "Pandas", "Power BI", "Statistics"],
            "eligibility_criteria": "B.Tech all branches; min 7.8 CGPA.",
            "minimum_cgpa": 7.8,
            "application_deadline": now + timedelta(days=21),
            "is_active": True,
        },
        {
            "company": "Veridian Robotics",
            "title": "Embedded & Edge AI Engineer",
            "category": "Robotics & Hardware",
            "job_type": JobType.PPO,
            "package_label": "16 LPA",
            "description": "Develop real-time perception pipelines in C++ and Python for autonomous mobile robots.",
            "location": "Hyderabad",
            "work_mode": WorkMode.ONSITE,
            "required_skills": ["C++", "Python", "ROS2", "Linux", "Computer Vision"],
            "eligibility_criteria": "CSE, ECE, Mechanical; min 8.0 CGPA.",
            "minimum_cgpa": 8.0,
            "application_deadline": now + timedelta(days=5),
            "is_active": True,
        },
        {
            "company": "NexaCloud Systems",
            "title": "Cloud DevOps Graduate Trainee",
            "category": "Development & IT",
            "job_type": JobType.FULL_TIME,
            "package_label": "10.5 LPA",
            "description": "Manage Kubernetes clusters, Terraform modules, and observability stacks.",
            "location": "Bengaluru",
            "work_mode": WorkMode.HYBRID,
            "required_skills": ["Linux", "Kubernetes", "Terraform", "AWS", "CI/CD"],
            "eligibility_criteria": "B.Tech CSE/IT; min 7.0 CGPA.",
            "minimum_cgpa": 7.0,
            "application_deadline": now - timedelta(days=2),
            "is_active": True,
        },
    ]

    opps_by_title: dict[str, Opportunity] = {}
    for o_spec in opps_spec:
        existing_o = db.scalar(
            select(Opportunity).where(Opportunity.title == o_spec["title"])
        )
        if not existing_o:
            comp = companies_by_name[o_spec["company"]]
            existing_o = Opportunity(
                company_id=comp.id,
                created_by=officer.id,
                title=o_spec["title"],
                category=o_spec["category"],
                job_type=o_spec["job_type"],
                package_label=o_spec["package_label"],
                description=o_spec["description"],
                location=o_spec["location"],
                work_mode=o_spec["work_mode"],
                required_skills=o_spec["required_skills"],
                eligibility_criteria=o_spec["eligibility_criteria"],
                minimum_cgpa=o_spec["minimum_cgpa"],
                application_deadline=o_spec["application_deadline"],
                is_active=o_spec["is_active"],
            )
            db.add(existing_o)
            db.flush()
        opps_by_title[o_spec["title"]] = existing_o

    # 4. Applications, Status History & Interview Events
    aarav = users_by_email["aarav.sharma@placementhub.edu"]
    diya = users_by_email["diya.patel@placementhub.edu"]
    ananya = users_by_email["ananya.iyer@placementhub.edu"]

    opp_backend = opps_by_title["Software Engineer - Backend (Python/FastAPI)"]
    opp_frontend = opps_by_title["Product Design & Frontend Intern"]
    opp_data = opps_by_title["Data Analyst – Risk Modeling"]

    app1 = db.scalar(
        select(Application).where(
            Application.student_id == aarav.id,
            Application.opportunity_id == opp_backend.id,
        )
    )
    if not app1:
        app1 = Application(
            student_id=aarav.id,
            opportunity_id=opp_backend.id,
            status=ApplicationStatus.INTERVIEW,
        )
        db.add(app1)
        db.flush()
        db.add_all(
            [
                ApplicationStatusHistory(
                    application_id=app1.id,
                    previous_status=None,
                    new_status=ApplicationStatus.APPLIED,
                    changed_by=aarav.id,
                    remarks="Submitted application with portfolio.",
                ),
                ApplicationStatusHistory(
                    application_id=app1.id,
                    previous_status=ApplicationStatus.APPLIED,
                    new_status=ApplicationStatus.SHORTLISTED,
                    changed_by=officer.id,
                    remarks="Meets CGPA and backend project criteria.",
                ),
                ApplicationStatusHistory(
                    application_id=app1.id,
                    previous_status=ApplicationStatus.SHORTLISTED,
                    new_status=ApplicationStatus.INTERVIEW,
                    changed_by=officer.id,
                    remarks="Scheduled for Technical Round 1.",
                ),
            ]
        )
        db.add(
            InterviewEvent(
                application_id=app1.id,
                round_name="Technical Round 1 – System & API Design",
                scheduled_at=now + timedelta(days=2),
                mode=InterviewMode.ONLINE,
                meeting_details="https://meet.google.com/phub-tech-round1",
                remarks="Prepare FastAPI & PostgreSQL schema design.",
            )
        )

    app2 = db.scalar(
        select(Application).where(
            Application.student_id == diya.id,
            Application.opportunity_id == opp_backend.id,
        )
    )
    if not app2:
        app2 = Application(
            student_id=diya.id,
            opportunity_id=opp_backend.id,
            status=ApplicationStatus.SELECTED,
        )
        db.add(app2)
        db.flush()
        db.add_all(
            [
                ApplicationStatusHistory(
                    application_id=app2.id,
                    previous_status=None,
                    new_status=ApplicationStatus.APPLIED,
                    changed_by=diya.id,
                ),
                ApplicationStatusHistory(
                    application_id=app2.id,
                    previous_status=ApplicationStatus.APPLIED,
                    new_status=ApplicationStatus.SELECTED,
                    changed_by=officer.id,
                    remarks="Offer extended! Congratulations.",
                ),
            ]
        )

    app3 = db.scalar(
        select(Application).where(
            Application.student_id == ananya.id,
            Application.opportunity_id == opp_data.id,
        )
    )
    if not app3:
        app3 = Application(
            student_id=ananya.id,
            opportunity_id=opp_data.id,
            status=ApplicationStatus.ASSESSMENT,
        )
        db.add(app3)
        db.flush()
        db.add(
            InterviewEvent(
                application_id=app3.id,
                round_name="SQL & Risk Modeling Assessment",
                scheduled_at=now + timedelta(days=3),
                mode=InterviewMode.ONLINE,
                meeting_details="https://meet.google.com/finpulse-sql",
            )
        )

    # 5. Outreach log
    existing_outreach = db.scalar(select(CompanyOutreach))
    if not existing_outreach:
        db.add(
            CompanyOutreach(
                company_id=companies_by_name["NexaCloud Systems"].id,
                sent_by=officer.id,
                contact_email="campus-hiring@nexacloud.example.com",
                channel=OutreachChannel.EMAIL,
                subject="2027 Campus Drive Invitation – B.Tech CSE/IT Batch",
                message="Inviting NexaCloud Systems for our 2027 campus placement drive.",
            )
        )

    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed_database(session)
        print("Database seeded successfully.")
