import type {
  AdminDashboardStats,
  Application,
  ApplicationStatus,
  Company,
  CompanyOutreach,
  JDAnalysisResult,
  OfficerDashboardStats,
  Opportunity,
  StudentDashboardStats,
  User,
} from "@/types";

export const VALID_STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ["SHORTLISTED", "REJECTED"],
  SHORTLISTED: ["ASSESSMENT", "INTERVIEW", "REJECTED"],
  ASSESSMENT: ["INTERVIEW", "REJECTED"],
  INTERVIEW: ["SELECTED", "REJECTED"],
  SELECTED: [],
  REJECTED: [],
};

const now = new Date();
const daysFromNow = (days: number) =>
  new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
const daysAgo = (days: number) =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

export const INITIAL_USERS: User[] = [
  {
    id: "u-admin-1",
    full_name: "Dr. Meera Deshmukh",
    email: "admin@placementhub.edu",
    role: "ADMIN",
    department: "Administration",
    is_active: true,
    created_at: daysAgo(60),
    updated_at: daysAgo(2),
  },
  {
    id: "u-officer-1",
    full_name: "Prof. Rajesh Kulkarni",
    email: "officer@placementhub.edu",
    role: "PLACEMENT_OFFICER",
    department: "Training & Placement Cell",
    is_active: true,
    created_at: daysAgo(55),
    updated_at: daysAgo(1),
  },
  {
    id: "u-student-1",
    full_name: "Aarav Sharma",
    email: "aarav.sharma@placementhub.edu",
    role: "STUDENT",
    department: "Computer Science",
    graduation_year: 2027,
    cgpa: 8.65,
    is_active: true,
    created_at: daysAgo(40),
    updated_at: daysAgo(3),
  },
  {
    id: "u-student-2",
    full_name: "Diya Patel",
    email: "diya.patel@placementhub.edu",
    role: "STUDENT",
    department: "Information Technology",
    graduation_year: 2027,
    cgpa: 9.1,
    is_active: true,
    created_at: daysAgo(38),
    updated_at: daysAgo(2),
  },
  {
    id: "u-student-3",
    full_name: "Rohan Verma",
    email: "rohan.verma@placementhub.edu",
    role: "STUDENT",
    department: "Electronics & Comm.",
    graduation_year: 2027,
    cgpa: 7.45,
    is_active: true,
    created_at: daysAgo(35),
    updated_at: daysAgo(4),
  },
  {
    id: "u-student-4",
    full_name: "Ananya Iyer",
    email: "ananya.iyer@placementhub.edu",
    role: "STUDENT",
    department: "Computer Science",
    graduation_year: 2027,
    cgpa: 8.92,
    is_active: true,
    created_at: daysAgo(30),
    updated_at: daysAgo(1),
  },
  {
    id: "u-student-5",
    full_name: "Kabir Nair",
    email: "kabir.nair@placementhub.edu",
    role: "STUDENT",
    department: "Mechanical Engineering",
    graduation_year: 2027,
    cgpa: 6.8,
    is_active: true,
    created_at: daysAgo(28),
    updated_at: daysAgo(5),
  },
];

export const INITIAL_COMPANIES: Company[] = [
  {
    id: "c-1",
    name: "NexaCloud Systems",
    website: "https://nexacloud.example.com",
    description: "Enterprise cloud infrastructure and developer tooling.",
    industry: "Cloud & Infrastructure",
    created_at: daysAgo(45),
  },
  {
    id: "c-2",
    name: "FinPulse Analytics",
    website: "https://finpulse.example.com",
    description: "Real-time financial risk & data intelligence platform.",
    industry: "FinTech",
    created_at: daysAgo(40),
  },
  {
    id: "c-3",
    name: "Veridian Robotics",
    website: "https://veridian.example.com",
    description: "Autonomous warehouse robotics and embedded AI systems.",
    industry: "Robotics & AI",
    created_at: daysAgo(30),
  },
];

export const INITIAL_OPPORTUNITIES: Opportunity[] = [
  {
    id: "opp-1",
    company_id: "c-1",
    created_by: "u-officer-1",
    title: "Software Engineer - Backend (Python/FastAPI)",
    category: "Development & IT",
    job_type: "FULL_TIME",
    package_label: "14 LPA",
    description:
      "Join NexaCloud's core API platform team to build resilient microservices in Python, FastAPI, and PostgreSQL. You will collaborate with senior architects on distributed tracing, CI/CD pipelines, and high-throughput REST endpoints.",
    location: "Bengaluru",
    work_mode: "HYBRID",
    required_skills: ["Python", "FastAPI", "PostgreSQL", "Docker", "REST APIs"],
    eligibility_criteria: "B.Tech CSE/IT/ECE with no active backlogs; min 7.5 CGPA.",
    minimum_cgpa: 7.5,
    application_deadline: daysFromNow(14),
    is_active: true,
    created_at: daysAgo(10),
    updated_at: daysAgo(2),
  },
  {
    id: "opp-2",
    company_id: "c-2",
    created_by: "u-officer-1",
    title: "Product Design & Frontend Intern",
    category: "Design & Creative",
    job_type: "INTERNSHIP",
    package_label: "₹45,000/month",
    description:
      "Work alongside FinPulse's design systems team to craft accessible data-heavy dashboards in React, TypeScript, and Tailwind CSS.",
    location: "Pune",
    work_mode: "REMOTE",
    required_skills: ["React", "TypeScript", "Tailwind CSS", "Figma", "Next.js"],
    eligibility_criteria: "Open to all 2027 graduates with portfolio or GitHub projects; min 7.0 CGPA.",
    minimum_cgpa: 7.0,
    application_deadline: daysFromNow(9),
    is_active: true,
    created_at: daysAgo(8),
    updated_at: daysAgo(1),
  },
  {
    id: "opp-3",
    company_id: "c-2",
    created_by: "u-officer-1",
    title: "Data Analyst – Risk Modeling",
    category: "Data & Analytics",
    job_type: "FULL_TIME",
    package_label: "11.5 LPA",
    description:
      "Analyze transaction streams, build SQL reporting pipelines, and support credit-risk scoring models.",
    location: "Mumbai",
    work_mode: "ONSITE",
    required_skills: ["SQL", "Python", "Pandas", "Power BI", "Statistics"],
    eligibility_criteria: "B.Tech all branches; strong analytical skills; min 7.8 CGPA.",
    minimum_cgpa: 7.8,
    application_deadline: daysFromNow(21),
    is_active: true,
    created_at: daysAgo(6),
    updated_at: daysAgo(1),
  },
  {
    id: "opp-4",
    company_id: "c-3",
    created_by: "u-officer-1",
    title: "Embedded & Edge AI Engineer",
    category: "Robotics & Hardware",
    job_type: "PPO",
    package_label: "16 LPA",
    description:
      "6-month internship converting to full-time PPO. Develop real-time perception pipelines in C++ and Python for autonomous mobile robots.",
    location: "Hyderabad",
    work_mode: "ONSITE",
    required_skills: ["C++", "Python", "ROS2", "Linux", "Computer Vision"],
    eligibility_criteria: "CSE, ECE, Mechanical; min 8.0 CGPA.",
    minimum_cgpa: 8.0,
    application_deadline: daysFromNow(5),
    is_active: true,
    created_at: daysAgo(12),
    updated_at: daysAgo(3),
  },
  {
    id: "opp-5",
    company_id: "c-1",
    created_by: "u-officer-1",
    title: "Cloud DevOps Graduate Trainee",
    category: "Development & IT",
    job_type: "FULL_TIME",
    package_label: "10.5 LPA",
    description:
      "Manage Kubernetes clusters, Terraform modules, and observability stacks for multi-region workloads.",
    location: "Bengaluru",
    work_mode: "HYBRID",
    required_skills: ["Linux", "Kubernetes", "Terraform", "AWS", "CI/CD"],
    eligibility_criteria: "B.Tech CSE/IT; min 7.0 CGPA (Deadline closed demo).",
    minimum_cgpa: 7.0,
    application_deadline: daysAgo(2),
    is_active: true,
    created_at: daysAgo(20),
    updated_at: daysAgo(2),
  },
];

export const INITIAL_APPLICATIONS: Application[] = [
  {
    id: "app-1",
    student_id: "u-student-1",
    opportunity_id: "opp-1",
    status: "INTERVIEW",
    applied_at: daysAgo(8),
    updated_at: daysAgo(1),
    status_history: [
      {
        id: "hist-1",
        application_id: "app-1",
        previous_status: null,
        new_status: "APPLIED",
        changed_by: "u-student-1",
        changed_by_name: "Aarav Sharma",
        remarks: "Submitted application with portfolio.",
        created_at: daysAgo(8),
      },
      {
        id: "hist-2",
        application_id: "app-1",
        previous_status: "APPLIED",
        new_status: "SHORTLISTED",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Meets CGPA and backend project criteria.",
        created_at: daysAgo(5),
      },
      {
        id: "hist-3",
        application_id: "app-1",
        previous_status: "SHORTLISTED",
        new_status: "ASSESSMENT",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Cleared resume screening; invited to HackerRank test.",
        created_at: daysAgo(3),
      },
      {
        id: "hist-4",
        application_id: "app-1",
        previous_status: "ASSESSMENT",
        new_status: "INTERVIEW",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Scored 92% in coding assessment. Advanced to Technical Round 1.",
        created_at: daysAgo(1),
      },
    ],
    interviews: [
      {
        id: "int-1",
        application_id: "app-1",
        round_name: "Technical Round 1 – System & API Design",
        scheduled_at: daysFromNow(2),
        mode: "ONLINE",
        meeting_details: "https://meet.google.com/phub-tech-round1",
        remarks: "Prepare FastAPI & PostgreSQL schema design.",
        created_at: daysAgo(1),
      },
    ],
  },
  {
    id: "app-2",
    student_id: "u-student-1",
    opportunity_id: "opp-2",
    status: "ASSESSMENT",
    applied_at: daysAgo(6),
    updated_at: daysAgo(2),
    status_history: [
      {
        id: "hist-5",
        application_id: "app-2",
        previous_status: null,
        new_status: "APPLIED",
        changed_by: "u-student-1",
        changed_by_name: "Aarav Sharma",
        remarks: "Applied for Frontend Intern.",
        created_at: daysAgo(6),
      },
      {
        id: "hist-6",
        application_id: "app-2",
        previous_status: "APPLIED",
        new_status: "SHORTLISTED",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Shortlisted by FinPulse team.",
        created_at: daysAgo(4),
      },
      {
        id: "hist-7",
        application_id: "app-2",
        previous_status: "SHORTLISTED",
        new_status: "ASSESSMENT",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "UI take-home assessment assigned.",
        created_at: daysAgo(2),
      },
    ],
    interviews: [
      {
        id: "int-2",
        application_id: "app-2",
        round_name: "UI/React Assessment Review",
        scheduled_at: daysFromNow(4),
        mode: "ONLINE",
        meeting_details: "https://meet.google.com/finpulse-ui-review",
        remarks: "Submit GitHub link 24h before review.",
        created_at: daysAgo(2),
      },
    ],
  },
  {
    id: "app-3",
    student_id: "u-student-2",
    opportunity_id: "opp-1",
    status: "SELECTED",
    applied_at: daysAgo(9),
    updated_at: daysAgo(1),
    status_history: [
      {
        id: "hist-8",
        application_id: "app-3",
        previous_status: null,
        new_status: "APPLIED",
        changed_by: "u-student-2",
        changed_by_name: "Diya Patel",
        created_at: daysAgo(9),
      },
      {
        id: "hist-9",
        application_id: "app-3",
        previous_status: "APPLIED",
        new_status: "SHORTLISTED",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        created_at: daysAgo(7),
      },
      {
        id: "hist-10",
        application_id: "app-3",
        previous_status: "SHORTLISTED",
        new_status: "INTERVIEW",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        created_at: daysAgo(4),
      },
      {
        id: "hist-11",
        application_id: "app-3",
        previous_status: "INTERVIEW",
        new_status: "SELECTED",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Offer extended! Congratulations.",
        created_at: daysAgo(1),
      },
    ],
    interviews: [],
  },
  {
    id: "app-4",
    student_id: "u-student-4",
    opportunity_id: "opp-3",
    status: "SHORTLISTED",
    applied_at: daysAgo(5),
    updated_at: daysAgo(2),
    status_history: [
      {
        id: "hist-12",
        application_id: "app-4",
        previous_status: null,
        new_status: "APPLIED",
        changed_by: "u-student-4",
        changed_by_name: "Ananya Iyer",
        created_at: daysAgo(5),
      },
      {
        id: "hist-13",
        application_id: "app-4",
        previous_status: "APPLIED",
        new_status: "SHORTLISTED",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Strong SQL & statistics background.",
        created_at: daysAgo(2),
      },
    ],
    interviews: [],
  },
  {
    id: "app-5",
    student_id: "u-student-3",
    opportunity_id: "opp-2",
    status: "REJECTED",
    applied_at: daysAgo(7),
    updated_at: daysAgo(3),
    status_history: [
      {
        id: "hist-14",
        application_id: "app-5",
        previous_status: null,
        new_status: "APPLIED",
        changed_by: "u-student-3",
        changed_by_name: "Rohan Verma",
        created_at: daysAgo(7),
      },
      {
        id: "hist-15",
        application_id: "app-5",
        previous_status: "APPLIED",
        new_status: "REJECTED",
        changed_by: "u-officer-1",
        changed_by_name: "Prof. Rajesh Kulkarni",
        remarks: "Role required stronger React/TypeScript portfolio.",
        created_at: daysAgo(3),
      },
    ],
    interviews: [],
  },
];

export const INITIAL_OUTREACH: CompanyOutreach[] = [
  {
    id: "out-1",
    company_id: "c-1",
    company_name: "NexaCloud Systems",
    contact_email: "campus-hiring@nexacloud.example.com",
    channel: "EMAIL",
    subject: "2027 Campus Drive Invitation – B.Tech CSE/IT Batch",
    message:
      "Dear NexaCloud Talent Team, we would love to invite you for our 2027 campus placement drive and coordinate interview dates.",
    sent_by: "Prof. Rajesh Kulkarni",
    created_at: daysAgo(4),
  },
  {
    id: "out-2",
    company_id: "c-2",
    company_name: "FinPulse Analytics",
    contact_email: "talent@finpulse.example.com",
    channel: "LINKEDIN",
    subject: "Follow-up on Risk Modeling & Frontend Intern Drives",
    message:
      "Sharing shortlisted student profiles and confirming assessment schedule for next week.",
    sent_by: "Prof. Rajesh Kulkarni",
    created_at: daysAgo(2),
  },
];

// In-memory + localStorage-backed store for interactive frontend demo
const STORAGE_KEY = "placementhub_demo_state_v1";

export interface DemoState {
  users: User[];
  companies: Company[];
  opportunities: Opportunity[];
  applications: Application[];
  outreaches: CompanyOutreach[];
  currentUserId: string | null;
}

function loadState(): DemoState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DemoState>;
        return {
          users: parsed.users ?? INITIAL_USERS,
          companies: parsed.companies ?? INITIAL_COMPANIES,
          opportunities: parsed.opportunities ?? INITIAL_OPPORTUNITIES,
          applications: parsed.applications ?? INITIAL_APPLICATIONS,
          outreaches: parsed.outreaches ?? INITIAL_OUTREACH,
          currentUserId: parsed.currentUserId ?? null,
        };
      }
    } catch {
      // ignore storage errors
    }
  }
  return {
    users: INITIAL_USERS,
    companies: INITIAL_COMPANIES,
    opportunities: INITIAL_OPPORTUNITIES,
    applications: INITIAL_APPLICATIONS,
    outreaches: INITIAL_OUTREACH,
    currentUserId: null,
  };
}

function saveState(state: DemoState) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }
}

export function resetDemoState() {
  const fresh: DemoState = {
    users: INITIAL_USERS,
    companies: INITIAL_COMPANIES,
    opportunities: INITIAL_OPPORTUNITIES,
    applications: INITIAL_APPLICATIONS,
    outreaches: INITIAL_OUTREACH,
    currentUserId: null,
  };
  saveState(fresh);
  return fresh;
}

export function getState(): DemoState {
  return loadState();
}

export function setState(updater: (prev: DemoState) => DemoState): DemoState {
  const next = updater(loadState());
  saveState(next);
  return next;
}

export function hydrateOpportunity(opp: Opportunity, state: DemoState): Opportunity {
  const company = state.companies.find((c) => c.id === opp.company_id);
  const applicant_count = state.applications.filter(
    (a) => a.opportunity_id === opp.id
  ).length;
  return { ...opp, company, applicant_count };
}

export function hydrateApplication(app: Application, state: DemoState): Application {
  const student = state.users.find((u) => u.id === app.student_id);
  const rawOpp = state.opportunities.find((o) => o.id === app.opportunity_id);
  const opportunity = rawOpp ? hydrateOpportunity(rawOpp, state) : undefined;
  return { ...app, student, opportunity };
}

export function computeStudentDashboard(userId: string): StudentDashboardStats {
  const state = getState();
  const myApps = state.applications
    .filter((a) => a.student_id === userId)
    .map((a) => hydrateApplication(a, state));

  const activeStatuses: ApplicationStatus[] = [
    "APPLIED",
    "SHORTLISTED",
    "ASSESSMENT",
    "INTERVIEW",
  ];

  const upcomingAssessments = myApps.filter((a) => a.status === "ASSESSMENT").length;
  const upcomingInterviews = myApps.reduce(
    (acc, a) =>
      acc +
      a.interviews.filter((ev) => new Date(ev.scheduled_at).getTime() >= Date.now())
        .length,
    0
  );

  const recentActivity = myApps
    .flatMap((a) => a.status_history)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  const appliedIds = new Set(myApps.map((a) => a.opportunity_id));
  const recommended = state.opportunities
    .filter(
      (o) =>
        o.is_active &&
        new Date(o.application_deadline).getTime() > Date.now() &&
        !appliedIds.has(o.id)
    )
    .map((o) => hydrateOpportunity(o, state))
    .slice(0, 4);

  return {
    total_applications: myApps.length,
    active_applications: myApps.filter((a) => activeStatuses.includes(a.status)).length,
    upcoming_assessments: upcomingAssessments,
    upcoming_interviews: upcomingInterviews,
    selected_applications: myApps.filter((a) => a.status === "SELECTED").length,
    rejected_applications: myApps.filter((a) => a.status === "REJECTED").length,
    recent_activity: recentActivity,
    recommended_opportunities: recommended,
  };
}

export function computeOfficerDashboard(): OfficerDashboardStats {
  const state = getState();
  const activeDrives = state.opportunities.filter(
    (o) => o.is_active && new Date(o.application_deadline).getTime() > Date.now()
  ).length;

  const stages: ApplicationStatus[] = [
    "APPLIED",
    "SHORTLISTED",
    "ASSESSMENT",
    "INTERVIEW",
    "SELECTED",
    "REJECTED",
  ];

  const stage_breakdown = stages.map((stage) => ({
    stage,
    count: state.applications.filter((a) => a.status === stage).length,
  }));

  const opportunity_pipeline = state.opportunities.slice(0, 5).map((opp) => {
    const apps = state.applications.filter((a) => a.opportunity_id === opp.id);
    return {
      title: opp.title.length > 22 ? `${opp.title.slice(0, 22)}...` : opp.title,
      applicants: apps.length,
      selected: apps.filter((a) => a.status === "SELECTED").length,
    };
  });

  return {
    total_opportunities: state.opportunities.length,
    total_applications: state.applications.length,
    active_drives: activeDrives,
    shortlisted_students: state.applications.filter((a) =>
      ["SHORTLISTED", "ASSESSMENT", "INTERVIEW"].includes(a.status)
    ).length,
    selected_students: state.applications.filter((a) => a.status === "SELECTED").length,
    stage_breakdown,
    opportunity_pipeline,
  };
}

export function computeAdminDashboard(): AdminDashboardStats {
  const state = getState();
  return {
    total_users: state.users.length,
    active_users: state.users.filter((u) => u.is_active).length,
    students_count: state.users.filter((u) => u.role === "STUDENT").length,
    officers_count: state.users.filter((u) => u.role === "PLACEMENT_OFFICER").length,
    admins_count: state.users.filter((u) => u.role === "ADMIN").length,
    total_opportunities: state.opportunities.length,
    total_applications: state.applications.length,
  };
}

export function mockAnalyzeJD(rawText: string): JDAnalysisResult {
  const lower = rawText.toLowerCase();
  const skillsCatalog = [
    "Python",
    "FastAPI",
    "React",
    "Next.js",
    "TypeScript",
    "PostgreSQL",
    "SQL",
    "Docker",
    "Kubernetes",
    "AWS",
    "Tailwind CSS",
    "C++",
    "Java",
    "REST APIs",
    "Git",
  ];
  const matched = skillsCatalog.filter((s) => lower.includes(s.toLowerCase()));
  return {
    role: lower.includes("frontend")
      ? "Frontend / UI Engineer"
      : lower.includes("data")
      ? "Data Analyst"
      : "Software Development Engineer",
    required_skills: matched.length > 0 ? matched : ["Python", "SQL", "REST APIs", "Git"],
    qualifications: ["B.Tech / B.E. or equivalent", "Strong problem-solving skills"],
    experience_level: lower.includes("intern") ? "Internship / Fresher" : "Fresher (0-1 yrs)",
    responsibilities: [
      "Design and implement scalable application features",
      "Collaborate across engineering and product teams",
      "Write clean, tested, and maintainable code",
    ],
    ai_generated: true,
  };
}
