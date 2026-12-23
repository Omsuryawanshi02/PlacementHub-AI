# PlacementHub – Smart Campus Placement Management Platform

> **One Platform. Every Placement Opportunity. Complete Career Tracking.**

---

## 1. Project Introduction

**PlacementHub** is a full-stack campus placement management platform built for a single college's placement cell, placement officers, administrators, and students. It centralizes job opportunities, eligibility verification, application tracking, interview scheduling, and recruitment analytics in one structured, role-based web application, with optional GenAI-assisted job description analysis.

---

## 2. Problem Statement

College students typically receive placement updates across fragmented channels—WhatsApp groups, emails, notice boards, and ad-hoc spreadsheets. Tracking eligibility rules, application deadlines, assessment dates, interview rounds, and final selection statuses across multiple drives is error-prone and stressful.

At the same time, placement officers and administrators lack a unified system to publish opportunities, enforce eligibility criteria consistently, record auditable status transitions, schedule interviews, and monitor real-time recruitment metrics.

PlacementHub solves this by providing a single source of truth backed by PostgreSQL, a FastAPI REST API, and a modern Next.js frontend.

---

## 3. Features

- **Role-Based Authentication & Access Control**: Secure JWT + HttpOnly cookie authentication with Argon2 password hashing and strict backend RBAC (`STUDENT`, `PLACEMENT_OFFICER`, `ADMIN`).
- **Student Dashboard**: Live database-backed metrics (total/active applications, upcoming assessments/interviews, selected/rejected counts), recent activity, and active opportunities.
- **Placement Opportunities**: Searchable, filterable, sortable job listings with company details, work mode, required skills, eligibility criteria, minimum CGPA, and deadline enforcement.
- **Application Tracker**: Stage-by-stage tracking (`APPLIED` → `SHORTLISTED` → `ASSESSMENT` → `INTERVIEW` → `SELECTED` / `REJECTED`) with full status history and interview schedules.
- **Placement Officer Portal**: Opportunity creation/editing/activation, applicant filtering, transactional status updates with remarks, and interview/assessment scheduling.
- **Admin Management**: User directory, search, role assignment/revocation, account activation/deactivation, and platform-wide statistics.
- **Optional AI Job Description Analyzer**: Backend-only LLM integration that extracts structured skills, qualifications, experience level, and responsibilities from raw JD text (gracefully disabled when no API key is configured).

---

## 4. User Roles

| Role | Capabilities | Registration |
| :--- | :--- | :--- |
| `STUDENT` | Discover opportunities, apply (if eligible & before deadline), track application status history and interview schedules, use AI JD analyzer. | Public `/register` |
| `PLACEMENT_OFFICER` | Create/edit/publish/deactivate opportunities, review applicants, update recruitment statuses (following valid transitions), schedule interviews/assessments, view officer analytics. | Admin-assigned |
| `ADMIN` | All platform oversight: manage users, assign/revoke roles, activate/deactivate accounts, view platform statistics. | Seeded / Admin-assigned |

---

## 5. Technology Stack

### Frontend
- **Framework**: Next.js (App Router) + React + TypeScript
- **Styling**: Tailwind CSS
- **Forms & Validation**: React Hook Form + Zod
- **Icons**: Lucide React
- **Charts**: Recharts

### Backend
- **Framework**: Python 3.12 + FastAPI
- **Validation**: Pydantic v2
- **ORM & Migrations**: SQLAlchemy 2.x + Alembic
- **Auth & Security**: JWT (`PyJWT` / `python-jose`), Argon2 (`pwdlib` / `passlib[argon2]`), HttpOnly cookies

### Database
- **PostgreSQL** (local via Docker Compose, or Neon / Supabase PostgreSQL)

### Testing & Tooling
- **Backend**: Pytest + HTTPX
- **Frontend**: ESLint, Prettier, TypeScript compiler checks, component tests, and Playwright E2E tests (where applicable)
- **Containers**: Docker Compose for local PostgreSQL

---

## 6. System Architecture

```text
STUDENT / PLACEMENT OFFICER / ADMIN
              |
              v
      NEXT.JS FRONTEND (App Router, TypeScript, Tailwind)
              |
              v  (REST API over HTTP/JSON + HttpOnly JWT Cookies)
       FASTAPI BACKEND (/api/v1)
              |
       +------+------+---------------+
       |             |               |
       v             v               v
   AUTH SERVICE  BUSINESS SERVICES  OPTIONAL AI SERVICE
   (JWT/Argon2)  (Eligibility/FSM)  (Backend-only LLM)
       |             |               |
       +------+------+---------------+
              |
              v
        SQLALCHEMY 2.x ORM + ALEMBIC
              |
              v
          POSTGRESQL
```

- The frontend **never** connects directly to PostgreSQL.
- Database credentials, JWT secrets, and LLM API keys remain strictly on the backend.
- All eligibility checks, duplicate-application prevention, and status transition rules are enforced on the backend.

---

## 7. Database Schema

All tables use **UUID** primary keys, foreign-key constraints, appropriate indexes, and timezone-aware timestamps (`TIMESTAMPTZ`).

| Table | Key Columns & Constraints |
| :--- | :--- |
| `users` | `id` (UUID PK), `full_name`, `email` (UNIQUE), `password_hash`, `role`, `department`, `graduation_year`, `cgpa` (optional), `is_active`, `created_at`, `updated_at` |
| `companies` | `id` (UUID PK), `name`, `website`, `description`, `industry`, `created_at` |
| `opportunities` | `id` (UUID PK), `company_id` (FK → `companies`), `created_by` (FK → `users`), `title`, `description`, `location`, `work_mode`, `required_skills`, `eligibility_criteria`, `minimum_cgpa`, `application_deadline`, `is_active`, `created_at`, `updated_at` |
| `applications` | `id` (UUID PK), `student_id` (FK → `users`), `opportunity_id` (FK → `opportunities`), `status`, `applied_at`, `updated_at` — **UNIQUE(`student_id`, `opportunity_id`)** |
| `application_status_history` | `id` (UUID PK), `application_id` (FK → `applications`), `previous_status`, `new_status`, `changed_by` (FK → `users`), `remarks`, `created_at` |
| `interview_events` | `id` (UUID PK), `application_id` (FK → `applications`), `round_name`, `scheduled_at`, `mode`, `meeting_details`, `remarks`, `created_at` |

### Status Transition Rules
- `APPLIED` → `SHORTLISTED` | `REJECTED`
- `SHORTLISTED` → `ASSESSMENT` | `INTERVIEW` | `REJECTED`
- `ASSESSMENT` → `INTERVIEW` | `REJECTED`
- `INTERVIEW` → `SELECTED` | `REJECTED`

Status updates and their `application_status_history` entries are committed atomically in a single database transaction.

---

## 8. API Endpoint List

Base prefix: `/api/v1` (Swagger UI available at `/docs`, ReDoc at `/redoc`).

### Authentication
- `POST /api/v1/auth/register` — Register a new student account
- `POST /api/v1/auth/login` — Authenticate and receive JWT / HttpOnly cookie
- `POST /api/v1/auth/logout` — Clear authentication cookie
- `GET /api/v1/auth/me` — Get current authenticated user profile

### Opportunities
- `GET /api/v1/opportunities` — List opportunities (supports pagination, search, filters, sorting)
- `GET /api/v1/opportunities/{opportunity_id}` — Get opportunity details
- `POST /api/v1/opportunities` — Create opportunity (`PLACEMENT_OFFICER`, `ADMIN`)
- `PATCH /api/v1/opportunities/{opportunity_id}` — Update/activate/deactivate opportunity (`PLACEMENT_OFFICER`, `ADMIN`)
- `DELETE /api/v1/opportunities/{opportunity_id}` — Delete opportunity (`PLACEMENT_OFFICER`, `ADMIN`)

### Applications
- `POST /api/v1/applications` — Apply to an opportunity (`STUDENT`; validates deadline, active status, eligibility, and duplicates)
- `GET /api/v1/applications/me` — List current student's applications
- `GET /api/v1/applications/{application_id}` — Get application details + status history + interviews
- `PATCH /api/v1/applications/{application_id}/status` — Update application status (`PLACEMENT_OFFICER`, `ADMIN`)
- `GET /api/v1/opportunities/{opportunity_id}/applications` — List applicants for an opportunity (`PLACEMENT_OFFICER`, `ADMIN`)

### Interview Management
- `POST /api/v1/applications/{application_id}/interviews` — Schedule an interview/assessment (`PLACEMENT_OFFICER`, `ADMIN`)
- `GET /api/v1/applications/{application_id}/interviews` — List interviews for an application
- `PATCH /api/v1/interviews/{interview_id}` — Update interview details (`PLACEMENT_OFFICER`, `ADMIN`)

### Dashboard & Admin
- `GET /api/v1/dashboard/student` — Student metrics and recent activity
- `GET /api/v1/dashboard/officer` — Officer metrics and recruitment charts data
- `GET /api/v1/dashboard/admin` — Platform-wide admin statistics
- `GET /api/v1/admin/users` — List/search users (`ADMIN`)
- `PATCH /api/v1/admin/users/{user_id}` — Update user role or active status (`ADMIN`)

### Optional AI
- `POST /api/v1/ai/analyze-jd` — Extract structured skills/qualifications from job description text

---

## 9. Project Directory Structure

```text
placementhub/
├── frontend/
│   ├── app/
│   │   ├── (auth)/              # /login, /register
│   │   ├── student/             # /student/dashboard, /opportunities, /applications
│   │   ├── officer/             # /officer/dashboard, /opportunities, /applications
│   │   ├── admin/               # /admin/users
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── common/
│   │   ├── dashboard/
│   │   ├── opportunities/
│   │   ├── applications/
│   │   └── layout/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── types/
│   └── validation/
├── backend/
│   ├── app/
│   │   ├── api/v1/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── middleware/
│   │   ├── ai/
│   │   ├── db/
│   │   └── main.py
│   ├── alembic/
│   ├── tests/
│   └── requirements.txt
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   └── api-documentation.md
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## 10. Environment Setup

Copy `.env.example` to `.env` (for backend / Docker) and configure `frontend/.env.local` for the frontend. Never commit `.env` files.

Key environment variables:
- `DATABASE_URL` — PostgreSQL connection string (e.g., `postgresql+psycopg://placementhub:placementhub@localhost:5432/placementhub`)
- `JWT_SECRET_KEY` — Strong random secret for signing JWTs
- `JWT_ALGORITHM` — `HS256`
- `ACCESS_TOKEN_EXPIRE_MINUTES` — Token lifetime (e.g., `60`)
- `CORS_ORIGINS` — Allowed frontend origins (e.g., `http://localhost:3000`)
- `NEXT_PUBLIC_API_URL` — Backend API base URL (e.g., `http://localhost:8000/api/v1`)
- `AI_PROVIDER_API_KEY` — Optional LLM API key (leave empty to run in disabled AI mode)

---

## 11. PostgreSQL Configuration

Start a local PostgreSQL instance using Docker Compose:

```bash
docker compose up -d db
```

Alternatively, point `DATABASE_URL` in `.env` to a managed **Neon** or **Supabase** PostgreSQL instance.

---

## 12. Database Migrations

From the `backend/` directory (with your virtual environment activated):

```bash
alembic upgrade head
```

---

## 13. Seed Data Instructions

Run the idempotent seed script from `backend/` to populate synthetic demo records (1 admin, 1 placement officer, 5 students, 3 fictional companies, 5 fictional opportunities, sample applications, status history, and interview events):

```bash
python -m app.db.seed
```

---

## 14. Frontend Startup

From the `frontend/` directory:

```bash
npm install
npm run dev
```

The frontend runs at `http://localhost:3000`.

---

## 15. Backend Startup

From the `backend/` directory:

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API runs at `http://localhost:8000` and OpenAPI docs at `http://localhost:8000/docs`.

---

## 16. Test Execution

### Backend Tests
From `backend/`:
```bash
pytest -v
```

### Frontend Checks & Tests
From `frontend/`:
```bash
npm run lint
npx tsc --noEmit
npm test
```

---

## 17. AI Configuration

The **AI Job Description Analyzer** (`POST /api/v1/ai/analyze-jd`) is completely optional:
- Set `AI_PROVIDER_API_KEY` (and optional model/provider variables) in `.env` to enable it.
- If `AI_PROVIDER_API_KEY` is unset or empty, the backend runs in **disabled AI mode**, returning a clear `503` / disabled status on the AI endpoint while all core placement workflows continue working normally.
- AI outputs are validated against a Pydantic schema, labeled as AI-generated and subject to verification, and never modify official application statuses.

---

## 18. Demo Credentials

*(Synthetic demonstration accounts created by the seed script)*

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@placementhub.edu` | `Admin@1234` |
| **Placement Officer** | `officer@placementhub.edu` | `Officer@1234` |
| **Student 1** | `aarav.sharma@placementhub.edu` | `Student@1234` |
| **Student 2** | `diya.patel@placementhub.edu` | `Student@1234` |

---

## 19. Known Limitations

- Designed for a **single college** in the MVP (no multi-tenant isolation or college billing).
- Notification center is scoped to an in-app notification area/placeholder rather than external email/SMS/push delivery.
- File uploads (e.g., resume PDFs) are outside the core MVP scope unless added as an extension.

---

## 20. Future Improvements

- Multi-college tenancy and department-level sub-administrators.
- Automated email/calendar notifications for deadlines and interview schedules.
- Student resume upload and profile completeness scoring.
- Bulk CSV/Excel export for placement cell reporting.
