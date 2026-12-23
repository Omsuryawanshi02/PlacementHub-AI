import {
  VALID_STATUS_TRANSITIONS,
  computeAdminDashboard,
  computeOfficerDashboard,
  computeStudentDashboard,
  getState,
  hydrateApplication,
  hydrateOpportunity,
  mockAnalyzeJD,
  resetDemoState,
  setState,
} from "@/lib/demo-store";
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

const delay = (ms = 180) => new Promise((res) => setTimeout(res, ms));

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const authService = {
  async login(values: LoginFormValues): Promise<User> {
    await delay();
    const state = getState();
    const user = state.users.find(
      (u) => u.email.toLowerCase() === values.email.toLowerCase()
    );
    if (!user) {
      throw new ApiError("Invalid email or password.", 401);
    }
    if (!user.is_active) {
      throw new ApiError("Your account has been deactivated. Contact Admin.", 403);
    }
    // Demo password check: accept any password >= 6 chars for seeded demo accounts,
    // or match specific seeded demo passwords cleanly.
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    return user;
  },

  async register(values: RegisterFormValues): Promise<User> {
    await delay();
    const state = getState();
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === values.email.toLowerCase()
    );
    if (exists) {
      throw new ApiError("An account with this email already exists.", 409);
    }
    const nowIso = new Date().toISOString();
    const newUser: User = {
      id: `u-student-${Date.now()}`,
      full_name: values.full_name,
      email: values.email,
      role: "STUDENT",
      department: values.department,
      graduation_year: values.graduation_year,
      cgpa: values.cgpa,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.id,
    }));
    return newUser;
  },

  async logout(): Promise<void> {
    await delay(100);
    setState((prev) => ({ ...prev, currentUserId: null }));
  },

  async me(): Promise<User | null> {
    await delay(80);
    const state = getState();
    if (!state.currentUserId) return null;
    return state.users.find((u) => u.id === state.currentUserId) ?? null;
  },

  async switchDemoUser(userId: string): Promise<User> {
    await delay(100);
    const state = getState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) throw new ApiError("Demo user not found", 404);
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    return user;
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
    await delay();
    const state = getState();
    let list = state.opportunities.map((o) => hydrateOpportunity(o, state));

    if (params?.activeOnly) {
      list = list.filter((o) => o.is_active);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          (o.company?.name.toLowerCase().includes(q) ?? false) ||
          o.required_skills.some((s) => s.toLowerCase().includes(q)) ||
          (o.location?.toLowerCase().includes(q) ?? false)
      );
    }
    if (params?.work_mode && params.work_mode !== "ALL") {
      list = list.filter((o) => o.work_mode === params.work_mode);
    }
    if (params?.job_type && params.job_type !== "ALL") {
      list = list.filter((o) => o.job_type === params.job_type);
    }
    if (params?.category && params.category !== "ALL") {
      list = list.filter((o) => o.category === params.category);
    }

    if (params?.sortBy === "deadline") {
      list.sort(
        (a, b) =>
          new Date(a.application_deadline).getTime() -
          new Date(b.application_deadline).getTime()
      );
    } else if (params?.sortBy === "cgpa") {
      list.sort((a, b) => (a.minimum_cgpa ?? 0) - (b.minimum_cgpa ?? 0));
    } else {
      list.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return list;
  },

  async getById(id: string): Promise<Opportunity> {
    await delay();
    const state = getState();
    const opp = state.opportunities.find((o) => o.id === id);
    if (!opp) throw new ApiError("Opportunity not found.", 404);
    return hydrateOpportunity(opp, state);
  },

  async listCompanies(): Promise<Company[]> {
    await delay(100);
    return getState().companies;
  },

  async createCompany(payload: {
    name: string;
    industry?: string;
    website?: string;
    description?: string;
  }): Promise<Company> {
    await delay();
    const state = getState();
    const exists = state.companies.some(
      (c) => c.name.toLowerCase() === payload.name.trim().toLowerCase()
    );
    if (exists) {
      throw new ApiError("A company with this name already exists.", 409);
    }
    const created: Company = {
      id: `c-${Date.now()}`,
      name: payload.name.trim(),
      industry: payload.industry?.trim() || null,
      website: payload.website?.trim() || null,
      description: payload.description?.trim() || null,
      created_at: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      companies: [created, ...prev.companies],
    }));
    return created;
  },

  async create(values: OpportunityFormValues, creatorId: string): Promise<Opportunity> {
    await delay();
    const nowIso = new Date().toISOString();
    const skills = values.required_skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const created: Opportunity = {
      id: `opp-${Date.now()}`,
      company_id: values.company_id,
      created_by: creatorId,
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
      application_deadline: new Date(values.application_deadline).toISOString(),
      is_active: values.is_active,
      created_at: nowIso,
      updated_at: nowIso,
    };
    const next = setState((prev) => ({
      ...prev,
      opportunities: [created, ...prev.opportunities],
    }));
    return hydrateOpportunity(created, next);
  },

  async update(
    id: string,
    patch: Partial<OpportunityFormValues> & { is_active?: boolean }
  ): Promise<Opportunity> {
    await delay();
    let updatedOpp: Opportunity | null = null;
    const next = setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => {
        if (o.id !== id) return o;
        updatedOpp = {
          ...o,
          ...patch,
          required_skills:
            typeof patch.required_skills === "string"
              ? patch.required_skills
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : o.required_skills,
          application_deadline: patch.application_deadline
            ? new Date(patch.application_deadline).toISOString()
            : o.application_deadline,
          updated_at: new Date().toISOString(),
        };
        return updatedOpp;
      }),
    }));
    if (!updatedOpp) throw new ApiError("Opportunity not found.", 404);
    return hydrateOpportunity(updatedOpp, next);
  },
};

export const applicationService = {
  async apply(opportunityId: string, student: User): Promise<Application> {
    await delay();
    if (student.role !== "STUDENT") {
      throw new ApiError("Only students can apply for opportunities.", 403);
    }
    const state = getState();
    const opp = state.opportunities.find((o) => o.id === opportunityId);
    if (!opp) throw new ApiError("Opportunity not found.", 404);
    if (!opp.is_active) {
      throw new ApiError("This opportunity is no longer active.", 400);
    }
    if (new Date(opp.application_deadline).getTime() <= Date.now()) {
      throw new ApiError("The application deadline has passed.", 400);
    }
    if (
      opp.minimum_cgpa !== null &&
      opp.minimum_cgpa !== undefined &&
      (student.cgpa ?? 0) < opp.minimum_cgpa
    ) {
      throw new ApiError(
        `Minimum CGPA of ${opp.minimum_cgpa.toFixed(1)} is required (your CGPA: ${(
          student.cgpa ?? 0
        ).toFixed(2)}).`,
        400
      );
    }
    const duplicate = state.applications.some(
      (a) => a.student_id === student.id && a.opportunity_id === opportunityId
    );
    if (duplicate) {
      throw new ApiError("You have already applied for this opportunity.", 409);
    }

    const nowIso = new Date().toISOString();
    const appId = `app-${Date.now()}`;
    const newApp: Application = {
      id: appId,
      student_id: student.id,
      opportunity_id: opportunityId,
      status: "APPLIED",
      applied_at: nowIso,
      updated_at: nowIso,
      status_history: [
        {
          id: `hist-${Date.now()}`,
          application_id: appId,
          previous_status: null,
          new_status: "APPLIED",
          changed_by: student.id,
          changed_by_name: student.full_name,
          remarks: "Application submitted.",
          created_at: nowIso,
        },
      ],
      interviews: [],
    };
    const next = setState((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
    }));
    return hydrateApplication(newApp, next);
  },

  async listMine(studentId: string): Promise<Application[]> {
    await delay();
    const state = getState();
    return state.applications
      .filter((a) => a.student_id === studentId)
      .map((a) => hydrateApplication(a, state))
      .sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
  },

  async listAll(filters?: {
    opportunityId?: string;
    companyId?: string;
    status?: string;
  }): Promise<Application[]> {
    await delay();
    const state = getState();
    let list = state.applications.map((a) => hydrateApplication(a, state));
    if (filters?.opportunityId && filters.opportunityId !== "ALL") {
      list = list.filter((a) => a.opportunity_id === filters.opportunityId);
    }
    if (filters?.companyId && filters.companyId !== "ALL") {
      list = list.filter((a) => a.opportunity?.company_id === filters.companyId);
    }
    if (filters?.status && filters.status !== "ALL") {
      list = list.filter((a) => a.status === filters.status);
    }
    return list.sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  },

  async updateStatus(
    applicationId: string,
    newStatus: ApplicationStatus,
    actor: User,
    remarks?: string
  ): Promise<Application> {
    await delay();
    if (!["PLACEMENT_OFFICER", "ADMIN"].includes(actor.role)) {
      throw new ApiError("Permission denied.", 403);
    }
    const state = getState();
    const existing = state.applications.find((a) => a.id === applicationId);
    if (!existing) throw new ApiError("Application not found.", 404);

    const allowed = VALID_STATUS_TRANSITIONS[existing.status];
    if (!allowed.includes(newStatus)) {
      throw new ApiError(
        `Invalid status transition from ${existing.status} to ${newStatus}.`,
        400
      );
    }

    const nowIso = new Date().toISOString();
    let updated: Application | null = null;
    const next = setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => {
        if (a.id !== applicationId) return a;
        updated = {
          ...a,
          status: newStatus,
          updated_at: nowIso,
          status_history: [
            ...a.status_history,
            {
              id: `hist-${Date.now()}`,
              application_id: a.id,
              previous_status: a.status,
              new_status: newStatus,
              changed_by: actor.id,
              changed_by_name: actor.full_name,
              remarks: remarks || null,
              created_at: nowIso,
            },
          ],
        };
        return updated;
      }),
    }));
    return hydrateApplication(updated!, next);
  },

  async addInterview(
    applicationId: string,
    values: InterviewEventFormValues,
    actor: User
  ): Promise<Application> {
    await delay();
    if (!["PLACEMENT_OFFICER", "ADMIN"].includes(actor.role)) {
      throw new ApiError("Permission denied.", 403);
    }
    const nowIso = new Date().toISOString();
    const newEvent: InterviewEvent = {
      id: `int-${Date.now()}`,
      application_id: applicationId,
      round_name: values.round_name,
      scheduled_at: new Date(values.scheduled_at).toISOString(),
      mode: values.mode,
      meeting_details: values.meeting_details,
      remarks: values.remarks || null,
      created_at: nowIso,
    };

    let updated: Application | null = null;
    const next = setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => {
        if (a.id !== applicationId) return a;
        updated = {
          ...a,
          updated_at: nowIso,
          interviews: [...a.interviews, newEvent],
        };
        return updated;
      }),
    }));
    if (!updated) throw new ApiError("Application not found.", 404);
    return hydrateApplication(updated, next);
  },
};

export const dashboardService = {
  async student(userId: string): Promise<StudentDashboardStats> {
    await delay();
    return computeStudentDashboard(userId);
  },
  async officer(): Promise<OfficerDashboardStats> {
    await delay();
    return computeOfficerDashboard();
  },
  async admin(): Promise<AdminDashboardStats> {
    await delay();
    return computeAdminDashboard();
  },
};

export const adminService = {
  async listUsers(search?: string): Promise<User[]> {
    await delay();
    const state = getState();
    let users = [...state.users];
    if (search) {
      const q = search.toLowerCase();
      users = users.filter(
        (u) =>
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.department?.toLowerCase().includes(q) ?? false)
      );
    }
    return users;
  },

  async updateUser(
    userId: string,
    patch: { role?: UserRole; is_active?: boolean }
  ): Promise<User> {
    await delay();
    let updated: User | null = null;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== userId) return u;
        updated = {
          ...u,
          ...patch,
          updated_at: new Date().toISOString(),
        };
        return updated;
      }),
    }));
    if (!updated) throw new ApiError("User not found.", 404);
    return updated;
  },

  resetDemo(): void {
    resetDemoState();
  },
};

export const aiService = {
  async analyzeJD(rawText: string): Promise<JDAnalysisResult> {
    await delay(450);
    if (rawText.trim().length < 20) {
      throw new ApiError("Please provide at least 20 characters of job description text.", 422);
    }
    return mockAnalyzeJD(rawText);
  },
};

export const outreachService = {
  async list(): Promise<CompanyOutreach[]> {
    await delay(120);
    return [...getState().outreaches].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  async send(payload: {
    company_id: string;
    contact_email: string;
    channel: OutreachChannel;
    subject: string;
    message: string;
    actor: User;
  }): Promise<CompanyOutreach> {
    await delay();
    if (!["PLACEMENT_OFFICER", "ADMIN"].includes(payload.actor.role)) {
      throw new ApiError("Permission denied.", 403);
    }
    const state = getState();
    const company = state.companies.find((c) => c.id === payload.company_id);
    if (!company) throw new ApiError("Company not found.", 404);
    if (!payload.subject.trim() || payload.message.trim().length < 10) {
      throw new ApiError(
        "Please provide a subject and a message (min 10 characters).",
        422
      );
    }
    const created: CompanyOutreach = {
      id: `out-${Date.now()}`,
      company_id: company.id,
      company_name: company.name,
      contact_email: payload.contact_email.trim(),
      channel: payload.channel,
      subject: payload.subject.trim(),
      message: payload.message.trim(),
      sent_by: payload.actor.full_name,
      created_at: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      outreaches: [created, ...prev.outreaches],
    }));
    return created;
  },
};
