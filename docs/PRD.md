# Product Requirements Document (PRD): PlacementHub

**Product Name:** PlacementHub – Smart Campus Placement Management Platform  
**Tagline:** One Platform. Every Placement Opportunity. Complete Career Tracking.  
**Version:** 1.0 (MVP)  
**Target Release:** Single-College Campus Deployment  

---

## 1. Executive Summary

**PlacementHub** is a centralized, role-based campus placement management platform built for colleges. It replaces fragmented communication channels (WhatsApp groups, emails, notice boards, spreadsheets) with a unified web application where students discover and apply to eligible opportunities, placement officers publish drives and manage recruitment stages, and administrators govern platform users and records. An optional, backend-only GenAI Job Description Analyzer helps extract structured skills and qualifications from unstructured job descriptions without ever making automated selection decisions.

---

## 2. Problem Statement & Objectives

### 2.1 Current Pain Points
- **Students** receive placement notices across scattered channels, making it hard to track deadlines, verify eligibility, and monitor application statuses, assessments, and interview schedules.
- **Placement Officers** struggle to publish structured opportunities, enforce eligibility criteria consistently, track applicant pipelines, and maintain auditable recruitment history.
- **Administrators** lack centralized visibility and governance over user accounts, roles, and campus-wide placement metrics.

### 2.2 Product Objectives
1. Centralize all campus placement opportunities, applications, and interview schedules in one database-backed platform.
2. Enforce eligibility, deadline, and duplicate-application rules reliably on the backend.
3. Provide real-time, role-specific dashboards backed by live PostgreSQL queries.
4. Maintain an immutable, auditable history of every recruitment status change.
5. Offer optional GenAI-assisted job description parsing with graceful fallback when disabled.

### 2.3 Non-Goals (Out of Scope for MVP)
- Multi-college tenancy, SaaS subscription billing, or payment processing.
- External SMS/WhatsApp/push notification delivery (in-app notification area/placeholder only).
- Autonomous AI agents or AI-driven candidate selection/status updates.
- RAG pipelines or complex enterprise HRIS integrations.

---

## 3. Target Users & Role Matrix

| Role | Description | Account Creation | Core Permissions |
| :--- | :--- | :--- | :--- |
| **STUDENT** | Enrolled student seeking campus placements. | Public self-registration (`/register`). | View active opportunities, apply (if eligible & before deadline), view own applications, status history, and interview schedules, use AI JD analyzer. |
| **PLACEMENT_OFFICER** | Campus placement cell coordinator. | Assigned by `ADMIN`. | Create/edit/publish/deactivate opportunities, view applicants, update application statuses (valid transitions only), add remarks, schedule interviews/assessments, view officer analytics, use AI JD analyzer. |
| **ADMIN** | Platform & college system administrator. | Seeded / Admin-assigned. | All platform oversight: manage users, assign/revoke roles, activate/deactivate accounts, view platform statistics, and oversee recruitment records. |

---

## 4. Functional Requirements & Screens

### 4.1 Global Layout & UX Requirements
- Responsive sidebar navigation, top bar, user profile menu, notification area/placeholder, page titles/breadcrumbs, and mobile navigation drawer.
- Toast notifications for success/error feedback.
- **Mandatory UI States on every data-driven page:**
  1. Loading state (skeletons/spinners)
  2. Empty state (clear message & next action)
  3. Error state (graceful fallback, never raw stack traces)
  4. Success feedback
  5. Inline form validation feedback (React Hook Form + Zod)

### 4.2 Required Screens

| Screen | Route | Primary Role(s) | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **1. Authentication** | `/login`, `/register` | Public / All | Student registration, login, logout, password visibility toggle, role-aware redirect to dashboard. Public registration strictly creates `STUDENT` accounts. |
| **2. Student Dashboard** | `/student/dashboard` | `STUDENT` | Live DB metrics: total applications, active applications, upcoming assessments, upcoming interviews, selected/rejected counts, recent activity, recent/recommended opportunities. |
| **3. Placement Opportunities** | `/student/opportunities` | `STUDENT` | Browse active opportunities with company info, job title, type, skills, eligibility, location/work mode, deadline. Search, filter, sort, view details, and Apply. |
| **4. Application Tracker** | `/student/applications` | `STUDENT` | Table/Kanban view across 6 stages (`APPLIED`, `SHORTLISTED`, `ASSESSMENT`, `INTERVIEW`, `SELECTED`, `REJECTED`), search/filter, status history timeline, interview schedules, timestamps. Read-only status for students. |
| **5. Officer Dashboard** | `/officer/dashboard` | `PLACEMENT_OFFICER` | Live DB metrics: total opportunities, total applications, active drives, shortlisted students, selected students, plus Recharts recruitment visualizations. |
| **6. Opportunity Management** | `/officer/opportunities` | `PLACEMENT_OFFICER`, `ADMIN` | Create/edit opportunities, publish/deactivate drives, configure eligibility & minimum CGPA, set deadlines, view per-opportunity applicants, search/filter. |
| **7. Application Management** | `/officer/applications` | `PLACEMENT_OFFICER`, `ADMIN` | View applicants, filter by company/opportunity/status, inspect student details, update status with remarks, schedule interviews/assessments, view status history. |
| **8. Partner Companies & Outreach** | `/officer/outreach` | `PLACEMENT_OFFICER`, `ADMIN` | Search partner companies, add new partner companies, send recruiter outreach (Email / LinkedIn / Phone), and view the outreach log. |
| **9. Admin Management** | `/admin/users` | `ADMIN` | View & search registered users, assign/revoke roles, activate/deactivate accounts, view platform statistics. |

---

## 5. Core User Workflows

### Workflow A: Student Registration
1. Student navigates to `/register` and submits name, email, password, and academic details (department, graduation year, optional CGPA).
2. Backend validates input via Pydantic, hashes password with Argon2, and persists the user with role `STUDENT` in PostgreSQL.
3. Student logs in via `/login` and is redirected to `/student/dashboard`.

### Workflow B: Publish Opportunity
1. Placement Officer logs in and opens `/officer/opportunities`.
2. Creates or selects a company, enters role details, required skills, eligibility criteria, minimum CGPA (optional), work mode, and application deadline.
3. Publishes the opportunity (`is_active = true`), making it visible to students.

### Workflow C: Apply for Opportunity
1. Student opens `/student/opportunities` and selects an opportunity.
2. Clicks **Apply**.
3. Backend atomically verifies:
   - Opportunity exists and `is_active == true`.
   - Current timestamp is before `application_deadline`.
   - Student meets configured eligibility rules (e.g., `minimum_cgpa` if set).
   - Student has not already applied (`UNIQUE(student_id, opportunity_id)`).
4. Creates `applications` record with status `APPLIED` and initial `application_status_history` entry in a single transaction.

### Workflow D: Manage Recruitment
1. Placement Officer opens `/officer/applications` and filters applicants.
2. Updates application status with remarks; backend validates state transition and records `applications.status` + `application_status_history` in one transaction.
3. Officer schedules assessment or interview round (`interview_events`), including round name, timestamp, mode, and meeting details.

### Workflow E: Track Application
1. Student opens `/student/applications` and selects an application.
2. Views current stage, chronological status history with remarks, and upcoming/past interview schedules.

---

## 6. Business Rules & State Machine

### 6.1 Application Status Transitions
Allowed transitions enforced by the backend:
- `APPLIED` → `SHORTLISTED` | `REJECTED`
- `SHORTLISTED` → `ASSESSMENT` | `INTERVIEW` | `REJECTED`
- `ASSESSMENT` → `INTERVIEW` | `REJECTED`
- `INTERVIEW` → `SELECTED` | `REJECTED`
- Terminal states: `SELECTED`, `REJECTED` (no further transitions).

Invalid transitions return `400 Bad Request` with a clear error message.

### 6.2 Application Guardrails
- Duplicate application → `409 Conflict`.
- Past deadline or inactive opportunity → `400 Bad Request`.
- Ineligible student (e.g., CGPA below `minimum_cgpa`) → `400 Bad Request`.

---

## 7. Optional GenAI Feature: AI Job Description Analyzer

- **Trigger:** Placement Officer or Student submits raw job description text to `POST /api/v1/ai/analyze-jd`.
- **Output Schema (Pydantic-validated):**
  - `role` (string)
  - `required_skills` (list of strings)
  - `qualifications` (list of strings)
  - `experience_level` (string)
  - `responsibilities` (list of strings)
- **Guardrails:**
  - Executed exclusively on the FastAPI backend; LLM API keys are never exposed to the frontend.
  - Clearly labeled in UI as **AI-generated and subject to verification**.
  - Cannot modify official application statuses or make hiring decisions.
  - Gracefully enters **disabled AI mode** when `AI_PROVIDER_API_KEY` is missing, without affecting any core placement workflows.

---

## 8. Non-Functional Requirements

### 8.1 Security & Privacy
- Argon2 password hashing; no plaintext passwords stored or logged.
- JWT authentication with expiration; HttpOnly, SameSite cookies where applicable.
- Strict backend RBAC on every protected route (frontend route guards are UX-only, never the security boundary).
- Explicit CORS configuration; parameterized SQLAlchemy queries; no raw stack traces in API responses.
- Synthetic demo data only—no real student PII or payment data.

### 8.2 Data Integrity & Performance
- UUID primary keys across all 7 relational tables (`users`, `companies`, `company_outreaches`, `opportunities`, `applications`, `application_status_history`, `interview_events`).
- Foreign-key constraints, unique constraints, and indexes on frequent filter/join columns.
- Pagination, search, filtering, and sorting on list endpoints.
- Timezone-aware timestamps (`TIMESTAMPTZ`).

---

## 9. Technical Stack & FastAPI-First Architecture

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, React Hook Form, Zod, Lucide React, Recharts. Communicates **100% with the FastAPI REST API** (`NEXT_PUBLIC_API_URL`) with zero client-side mock data.
- **Backend:** Python 3.12, FastAPI (`/api/v1`), Pydantic v2, SQLAlchemy 2.x, Alembic (`0001_initial`), Argon2 (`pwdlib`), PyJWT, Pytest.
- **Database:** PostgreSQL 16 (Docker Compose `db` service locally or Neon/Supabase).
- **Containerization:** Multi-service Docker Compose (`db`, `backend`, `frontend`) with automatic Alembic migrations and idempotent seeding on backend startup.
- **API Style:** Versioned REST (`/api/v1`) with OpenAPI/Swagger (`/docs`) and ReDoc (`/redoc`), covering `/auth/*`, `/opportunities/*`, `/companies/*`, `/outreach/*`, `/applications/*`, `/interviews/*`, `/dashboard/*`, `/admin/*`, and `/ai/analyze-jd`.

---

## 10. Acceptance Criteria & Verification

The MVP is complete when all core screens, backend endpoints, migrations, seed data, and tests pass, including these **10 mandatory end-to-end scenarios**:

1. A student can register successfully.
2. A registered student can log in.
3. An authenticated placement officer can create an opportunity.
4. A student can view active opportunities.
5. A student can apply successfully.
6. A student cannot apply twice to the same opportunity.
7. A student cannot apply after the deadline.
8. An unauthorized student cannot create an opportunity.
9. A placement officer can update an application status.
10. A student can view application status history.

Additional verification: invalid status transitions rejected, eligibility rules enforced, dashboard metrics match database state, responsive mobile layout verified, and AI disabled mode tested.
