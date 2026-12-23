from datetime import datetime, timedelta, timezone
from app.core.security import hash_password
from app.db.seed import seed_database
from app.models import Company, User, UserRole


def _auth_headers(client, email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_student_register_and_login(client):
    # 1. Student can register successfully
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Priya Deshpande",
            "email": "priya@placementhub.edu",
            "password": "Password@123",
            "department": "Computer Science",
            "graduation_year": 2027,
            "cgpa": 8.5,
        },
    )
    assert reg.status_code == 201
    assert reg.json()["role"] == "STUDENT"

    # Duplicate registration -> 409
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Priya Duplicate",
            "email": "priya@placementhub.edu",
            "password": "Password@123",
        },
    )
    assert dup.status_code == 409

    # 2. Registered student can log in
    headers = _auth_headers(client, "priya@placementhub.edu", "Password@123")
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "priya@placementhub.edu"


def test_full_recruitment_workflow_and_guardrails(client, db_session):
    # Seed officer, admin, and students
    officer = User(
        full_name="Prof. Officer",
        email="officer@placementhub.edu",
        password_hash=hash_password("Officer@1234"),
        role=UserRole.PLACEMENT_OFFICER,
        is_active=True,
    )
    admin = User(
        full_name="Dr. Admin",
        email="admin@placementhub.edu",
        password_hash=hash_password("Admin@1234"),
        role=UserRole.ADMIN,
        is_active=True,
    )
    student_low = User(
        full_name="Low CGPA Student",
        email="low@placementhub.edu",
        password_hash=hash_password("Student@1234"),
        role=UserRole.STUDENT,
        cgpa=6.5,
        is_active=True,
    )
    student_high = User(
        full_name="High CGPA Student",
        email="high@placementhub.edu",
        password_hash=hash_password("Student@1234"),
        role=UserRole.STUDENT,
        cgpa=8.8,
        is_active=True,
    )
    company = Company(name="NexaCloud Systems", industry="Cloud")
    db_session.add_all([officer, admin, student_low, student_high, company])
    db_session.commit()

    officer_headers = _auth_headers(client, "officer@placementhub.edu", "Officer@1234")
    high_headers = _auth_headers(client, "high@placementhub.edu", "Student@1234")
    low_headers = _auth_headers(client, "low@placementhub.edu", "Student@1234")
    admin_headers = _auth_headers(client, "admin@placementhub.edu", "Admin@1234")

    # 8. Unauthorized student cannot create an opportunity
    forbidden_opp = client.post(
        "/api/v1/opportunities",
        headers=high_headers,
        json={
            "company_id": str(company.id),
            "title": "Unauthorized Role",
            "description": "Should not be created by a student.",
            "eligibility_criteria": "All",
            "application_deadline": (
                datetime.now(timezone.utc) + timedelta(days=10)
            ).isoformat(),
        },
    )
    assert forbidden_opp.status_code == 403

    # 3. Authenticated placement officer can create an opportunity
    create_opp = client.post(
        "/api/v1/opportunities",
        headers=officer_headers,
        json={
            "company_id": str(company.id),
            "title": "Backend Engineer",
            "category": "Development & IT",
            "job_type": "FULL_TIME",
            "package_label": "14 LPA",
            "description": "Build scalable FastAPI and PostgreSQL services.",
            "location": "Bengaluru",
            "work_mode": "HYBRID",
            "required_skills": ["Python", "FastAPI", "PostgreSQL"],
            "eligibility_criteria": "Min 7.5 CGPA",
            "minimum_cgpa": 7.5,
            "application_deadline": (
                datetime.now(timezone.utc) + timedelta(days=10)
            ).isoformat(),
            "is_active": True,
        },
    )
    assert create_opp.status_code == 201
    opp_id = create_opp.json()["id"]

    # Create expired opportunity
    expired_opp = client.post(
        "/api/v1/opportunities",
        headers=officer_headers,
        json={
            "company_id": str(company.id),
            "title": "Expired Role",
            "description": "Deadline already passed.",
            "eligibility_criteria": "All",
            "application_deadline": (
                datetime.now(timezone.utc) - timedelta(days=1)
            ).isoformat(),
            "is_active": True,
        },
    )
    assert expired_opp.status_code == 201
    expired_opp_id = expired_opp.json()["id"]

    # 4. Student can view active opportunities
    opps_list = client.get("/api/v1/opportunities?active_only=true", headers=high_headers)
    assert opps_list.status_code == 200
    assert len(opps_list.json()) == 2

    # Ineligible CGPA rejected -> 400
    low_apply = client.post(
        "/api/v1/applications",
        headers=low_headers,
        json={"opportunity_id": opp_id},
    )
    assert low_apply.status_code == 400

    # 7. Student cannot apply after the deadline -> 400
    expired_apply = client.post(
        "/api/v1/applications",
        headers=high_headers,
        json={"opportunity_id": expired_opp_id},
    )
    assert expired_apply.status_code == 400

    # 5. Student can apply successfully
    apply_resp = client.post(
        "/api/v1/applications",
        headers=high_headers,
        json={"opportunity_id": opp_id},
    )
    assert apply_resp.status_code == 201
    app_id = apply_resp.json()["id"]
    assert apply_resp.json()["status"] == "APPLIED"

    # 6. Student cannot apply twice to the same opportunity -> 409
    dup_apply = client.post(
        "/api/v1/applications",
        headers=high_headers,
        json={"opportunity_id": opp_id},
    )
    assert dup_apply.status_code == 409

    # Invalid transition APPLIED -> SELECTED rejected -> 400
    invalid_trans = client.patch(
        f"/api/v1/applications/{app_id}/status",
        headers=officer_headers,
        json={"new_status": "SELECTED"},
    )
    assert invalid_trans.status_code == 400

    # 9. Placement officer can update an application status
    shortlist_resp = client.patch(
        f"/api/v1/applications/{app_id}/status",
        headers=officer_headers,
        json={"new_status": "SHORTLISTED", "remarks": "Strong Python skills"},
    )
    assert shortlist_resp.status_code == 200
    assert shortlist_resp.json()["status"] == "SHORTLISTED"

    # Schedule interview
    interview_resp = client.post(
        f"/api/v1/applications/{app_id}/interviews",
        headers=officer_headers,
        json={
            "round_name": "Technical Round 1",
            "scheduled_at": (
                datetime.now(timezone.utc) + timedelta(days=2)
            ).isoformat(),
            "mode": "ONLINE",
            "meeting_details": "https://meet.google.com/test-room",
        },
    )
    assert interview_resp.status_code == 201

    # 10. Student can view application status history & interviews
    detail_resp = client.get(f"/api/v1/applications/{app_id}", headers=high_headers)
    assert detail_resp.status_code == 200
    body = detail_resp.json()
    assert len(body["status_history"]) == 2
    assert body["status_history"][1]["new_status"] == "SHORTLISTED"
    assert len(body["interviews"]) == 1

    # Student cannot view another student's application -> 403
    other_view = client.get(f"/api/v1/applications/{app_id}", headers=low_headers)
    assert other_view.status_code == 403

    # Dashboards return real DB counts
    st_dash = client.get("/api/v1/dashboard/student", headers=high_headers)
    assert st_dash.status_code == 200
    assert st_dash.json()["total_applications"] == 1
    assert st_dash.json()["upcoming_interviews"] == 1

    of_dash = client.get("/api/v1/dashboard/officer", headers=officer_headers)
    assert of_dash.status_code == 200
    assert of_dash.json()["total_opportunities"] == 2
    assert of_dash.json()["total_applications"] == 1

    ad_dash = client.get("/api/v1/dashboard/admin", headers=admin_headers)
    assert ad_dash.status_code == 200
    assert ad_dash.json()["total_users"] == 4

    # Officer Outreach works
    out_resp = client.post(
        "/api/v1/outreach",
        headers=officer_headers,
        json={
            "company_id": str(company.id),
            "contact_email": "hr@nexacloud.example.com",
            "channel": "EMAIL",
            "subject": "Campus Drive 2027",
            "message": "Inviting your team for our 2027 campus drive.",
        },
    )
    assert out_resp.status_code == 201

    # AI disabled mode returns 503 cleanly without breaking core app
    ai_resp = client.post(
        "/api/v1/ai/analyze-jd",
        headers=high_headers,
        json={"text": "Looking for a Python FastAPI developer with SQL experience."},
    )
    assert ai_resp.status_code == 503


def test_seed_database_is_idempotent(db_session):
    seed_database(db_session)
    count_first = db_session.query(User).count()
    seed_database(db_session)
    count_second = db_session.query(User).count()
    assert count_first == 7
    assert count_second == 7
