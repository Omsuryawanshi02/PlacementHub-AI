import type {
  AdminDashboardStats,
  Application,
  ApplicationStatus,
  Company,
  CompanyOutreach,
  InterviewEvent,
  JDAnalysisResult,
  OfficerDashboardStats,
  Opportunity,
  OutreachChannel,
  StudentDashboardStats,
  User,
  UserRole,
} from "@/types";
import type {
  InterviewEventFormValues,
  LoginFormValues,
  OpportunityFormValues,
  RegisterFormValues,
} from "@/validation/schemas";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";
const TOKEN_KEY = "placementhub_access_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the backend API. Ensure FastAPI is running on port 8000.",
      503
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : Array.isArray(data?.detail)
        ? data.detail.map((d: { msg?: string }) => d.msg).join(", ")
        : "Request failed.";
    throw new ApiError(detail, res.status);
  }
  return data as T;
}

const DEMO_CREDENTIALS: Record<string, { email: string; password: string }> = {
  "u-student-1": {
    email: "aarav.sharma@placementhub.edu",
    password: "Student@1234",
  },
  "u-officer-1": {
    email: "officer@placementhub.edu",
    password: "Officer@1234",
  },
  "u-admin-1": {
    email: "admin@placementhub.edu",
    password: "Admin@1234",
  },
};

export const authService = {
  async login(values: LoginFormValues): Promise<User> {
    const res = await apiFetch<{ access_token: string; user: User }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(values),
      }
    );
    setToken(res.access_token);
    return res.user;
  },

  async register(values: RegisterFormValues): Promise<User> {
    await apiFetch<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        department: values.department,
        graduation_year: values.graduation_year,
        cgpa: values.cgpa,
      }),
    });
    return this.login({ email: values.email, password: values.password });
  },

  async logout(): Promise<void> {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } finally {
      setToken(null);
    }
  },

  async me(): Promise<User | null> {
    const token = getToken();
    if (!token) return null;
    try {
      return await apiFetch<User>("/auth/me");
    } catch {
      setToken(null);
      return null;
    }
  },

  async switchDemoUser(userId: string): Promise<User> {
    const creds = DEMO_CREDENTIALS[userId];
    if (!creds) throw new ApiError("Demo user not found.", 404);
    return this.login(creds);
  },
};

export const opportunityService = {
  async list(params?: {
    search?: string;
    work_mode?: string;
    job_type?: string;
    category?: string;
    activeOnly?: boolean;
    sortBy?: "deadline" | "newest" | "cgpa";
  }): Promise<Opportunity[]> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.work_mode && params.work_mode !== "ALL")
      qs.set("work_mode", params.work_mode);
    if (params?.job_type && params.job_type !== "ALL")
      qs.set("job_type", params.job_type);
    if (params?.category && params.category !== "ALL")
      qs.set("category", params.category);
    if (params?.activeOnly) qs.set("active_only", "true");
    if (params?.sortBy) qs.set("sort_by", params.sortBy);
    const query = qs.toString();
    return apiFetch<Opportunity[]>(
      `/opportunities${query ? `?${query}` : ""}`
    );
  },

  async getById(id: string): Promise<Opportunity> {
    return apiFetch<Opportunity>(`/opportunities/${id}`);
  },

  async listCompanies(): Promise<Company[]> {
    return apiFetch<Company[]>("/companies");
  },

  async createCompany(payload: {
    name: string;
    industry?: string;
    website?: string;
    description?: string;
  }): Promise<Company> {
    return apiFetch<Company>("/companies", {
      method: "POST",
      body: JSON.stringify({
        name: payload.name,
        industry: payload.industry || null,
        website: payload.website || null,
        description: payload.description || null,
      }),
    });
  },

  async create(
    values: OpportunityFormValues,
    _creatorId: string
  ): Promise<Opportunity> {
    void _creatorId;
    const skills = values.required_skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return apiFetch<Opportunity>("/opportunities", {
      method: "POST",
      body: JSON.stringify({
        company_id: values.company_id,
        title: values.title,
        category: values.category,
        job_type: values.job_type,
        package_label: values.package_label || null,
        description: values.description,
        location: values.location,
        work_mode: values.work_mode,
        required_skills: skills,
        eligibility_criteria: values.eligibility_criteria,
        minimum_cgpa: values.minimum_cgpa ?? null,
        application_deadline: new Date(
          values.application_deadline
        ).toISOString(),
        is_active: values.is_active,
      }),
    });
  },

  async update(
    id: string,
    patch: Partial<OpportunityFormValues> & { is_active?: boolean }
  ): Promise<Opportunity> {
    const body: Record<string, unknown> = { ...patch };
    if (typeof patch.required_skills === "string") {
      body.required_skills = patch.required_skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (patch.application_deadline) {
      body.application_deadline = new Date(
        patch.application_deadline
      ).toISOString();
    }
    return apiFetch<Opportunity>(`/opportunities/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
};

export const applicationService = {
  async apply(opportunityId: string, _student: User): Promise<Application> {
    void _student;
    return apiFetch<Application>("/applications", {
      method: "POST",
      body: JSON.stringify({ opportunity_id: opportunityId }),
    });
  },

  async listMine(_studentId: string): Promise<Application[]> {
    void _studentId;
    return apiFetch<Application[]>("/applications/me");
  },

  async listAll(filters?: {
    opportunityId?: string;
    companyId?: string;
    status?: string;
  }): Promise<Application[]> {
    const qs = new URLSearchParams();
    if (filters?.companyId && filters.companyId !== "ALL")
      qs.set("company_id", filters.companyId);
    if (filters?.opportunityId && filters.opportunityId !== "ALL")
      qs.set("opportunity_id", filters.opportunityId);
    if (filters?.status && filters.status !== "ALL")
      qs.set("status_filter", filters.status);
    const query = qs.toString();
    return apiFetch<Application[]>(`/applications${query ? `?${query}` : ""}`);
  },

  async updateStatus(
    applicationId: string,
    newStatus: ApplicationStatus,
    _actor: User,
    remarks?: string
  ): Promise<Application> {
    void _actor;
    return apiFetch<Application>(`/applications/${applicationId}/status`, {
      method: "PATCH",
      body: JSON.stringify({
        new_status: newStatus,
        remarks: remarks || null,
      }),
    });
  },

  async addInterview(
    applicationId: string,
    values: InterviewEventFormValues,
    _actor: User
  ): Promise<InterviewEvent> {
    void _actor;
    return apiFetch<InterviewEvent>(
      `/applications/${applicationId}/interviews`,
      {
        method: "POST",
        body: JSON.stringify({
          round_name: values.round_name,
          scheduled_at: new Date(values.scheduled_at).toISOString(),
          mode: values.mode,
          meeting_details: values.meeting_details || null,
          remarks: values.remarks || null,
        }),
      }
    );
  },
};

export const dashboardService = {
  async student(_userId: string): Promise<StudentDashboardStats> {
    void _userId;
    return apiFetch<StudentDashboardStats>("/dashboard/student");
  },
  async officer(): Promise<OfficerDashboardStats> {
    return apiFetch<OfficerDashboardStats>("/dashboard/officer");
  },
  async admin(): Promise<AdminDashboardStats> {
    return apiFetch<AdminDashboardStats>("/dashboard/admin");
  },
};

export const adminService = {
  async listUsers(search?: string): Promise<User[]> {
    const qs = new URLSearchParams();
    if (search) qs.set("search", search);
    const query = qs.toString();
    return apiFetch<User[]>(`/admin/users${query ? `?${query}` : ""}`);
  },

  async updateUser(
    userId: string,
    patch: { role?: UserRole; is_active?: boolean }
  ): Promise<User> {
    return apiFetch<User>(`/admin/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  resetDemo(): void {
    // Connected to live PostgreSQL database
  },
};

export const aiService = {
  async analyzeJD(rawText: string): Promise<JDAnalysisResult> {
    return apiFetch<JDAnalysisResult>("/ai/analyze-jd", {
      method: "POST",
      body: JSON.stringify({ text: rawText }),
    });
  },
};

export const outreachService = {
  async list(): Promise<CompanyOutreach[]> {
    return apiFetch<CompanyOutreach[]>("/outreach");
  },

  async send(payload: {
    company_id: string;
    contact_email: string;
    channel: OutreachChannel;
    subject: string;
    message: string;
    actor: User;
  }): Promise<CompanyOutreach> {
    return apiFetch<CompanyOutreach>("/outreach", {
      method: "POST",
      body: JSON.stringify({
        company_id: payload.company_id,
        contact_email: payload.contact_email,
        channel: payload.channel,
        subject: payload.subject,
        message: payload.message,
      }),
    });
  },
};
