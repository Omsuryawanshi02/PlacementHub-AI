export type UserRole = "STUDENT" | "PLACEMENT_OFFICER" | "ADMIN";

export type ApplicationStatus =
  | "APPLIED"
  | "SHORTLISTED"
  | "ASSESSMENT"
  | "INTERVIEW"
  | "SELECTED"
  | "REJECTED";

export const VALID_STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ["SHORTLISTED", "REJECTED"],
  SHORTLISTED: ["ASSESSMENT", "INTERVIEW", "REJECTED"],
  ASSESSMENT: ["INTERVIEW", "REJECTED"],
  INTERVIEW: ["SELECTED", "REJECTED"],
  SELECTED: [],
  REJECTED: [],
};

export type WorkMode = "ONSITE" | "REMOTE" | "HYBRID";

export type JobType = "FULL_TIME" | "INTERNSHIP" | "PPO";

export type InterviewMode = "ONLINE" | "IN_PERSON" | "PHONE";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department?: string | null;
  graduation_year?: number | null;
  cgpa?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Company {
  id: string;
  name: string;
  website?: string | null;
  description?: string | null;
  industry?: string | null;
  created_at: string;
}

export interface Opportunity {
  id: string;
  company_id: string;
  company?: Company;
  created_by: string;
  title: string;
  category: string;
  job_type: JobType;
  package_label?: string | null;
  description: string;
  location?: string | null;
  work_mode: WorkMode;
  required_skills: string[];
  eligibility_criteria: string;
  minimum_cgpa?: number | null;
  application_deadline: string;
  is_active: boolean;
  applicant_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  previous_status?: ApplicationStatus | null;
  new_status: ApplicationStatus;
  changed_by: string;
  changed_by_name?: string;
  remarks?: string | null;
  created_at: string;
}

export interface InterviewEvent {
  id: string;
  application_id: string;
  round_name: string;
  scheduled_at: string;
  mode: InterviewMode;
  meeting_details?: string | null;
  remarks?: string | null;
  created_at: string;
}

export interface Application {
  id: string;
  student_id: string;
  student?: User;
  opportunity_id: string;
  opportunity?: Opportunity;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
  status_history: ApplicationStatusHistory[];
  interviews: InterviewEvent[];
}

export interface StudentDashboardStats {
  total_applications: number;
  active_applications: number;
  upcoming_assessments: number;
  upcoming_interviews: number;
  selected_applications: number;
  rejected_applications: number;
  recent_activity: ApplicationStatusHistory[];
  recommended_opportunities: Opportunity[];
}

export interface OfficerDashboardStats {
  total_opportunities: number;
  total_applications: number;
  active_drives: number;
  shortlisted_students: number;
  selected_students: number;
  stage_breakdown: { stage: ApplicationStatus; count: number }[];
  opportunity_pipeline: { title: string; applicants: number; selected: number }[];
}

export interface AdminDashboardStats {
  total_users: number;
  active_users: number;
  students_count: number;
  officers_count: number;
  admins_count: number;
  total_opportunities: number;
  total_applications: number;
}

export interface JDAnalysisResult {
  role: string;
  required_skills: string[];
  qualifications: string[];
  experience_level: string;
  responsibilities: string[];
  ai_generated: boolean;
}

export type OutreachChannel = "EMAIL" | "LINKEDIN" | "PHONE";

export interface CompanyOutreach {
  id: string;
  company_id: string;
  company_name: string;
  contact_email: string;
  channel: OutreachChannel;
  subject: string;
  message: string;
  sent_by: string;
  created_at: string;
}
