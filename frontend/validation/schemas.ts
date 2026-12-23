import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid college email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    full_name: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Please enter a valid college email address"),
    department: z.string().min(2, "Department is required"),
    graduation_year: z.coerce
      .number()
      .int()
      .min(2024, "Graduation year must be 2024 or later")
      .max(2032, "Graduation year must be 2032 or earlier"),
    cgpa: z.coerce
      .number()
      .min(0, "CGPA cannot be negative")
      .max(10, "CGPA must be 10.0 or below"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const opportunitySchema = z.object({
  company_id: z.string().min(1, "Please select a company"),
  title: z.string().min(3, "Job title must be at least 3 characters"),
  category: z.string().min(2, "Category is required"),
  job_type: z.enum(["FULL_TIME", "INTERNSHIP", "PPO"]),
  package_label: z.string().optional(),
  description: z.string().min(20, "Description must be at least 20 characters"),
  location: z.string().min(2, "Location is required"),
  work_mode: z.enum(["ONSITE", "REMOTE", "HYBRID"]),
  required_skills: z.string().min(2, "Enter at least one skill (comma-separated)"),
  eligibility_criteria: z.string().min(5, "Eligibility criteria is required"),
  minimum_cgpa: z.coerce
    .number()
    .min(0, "Minimum CGPA must be 0 or above")
    .max(10, "Minimum CGPA cannot exceed 10")
    .optional(),
  application_deadline: z.string().min(1, "Application deadline is required"),
  is_active: z.boolean().default(true),
});

export type OpportunityFormValues = z.infer<typeof opportunitySchema>;

export const statusUpdateSchema = z.object({
  new_status: z.enum([
    "APPLIED",
    "SHORTLISTED",
    "ASSESSMENT",
    "INTERVIEW",
    "SELECTED",
    "REJECTED",
  ]),
  remarks: z.string().max(500, "Remarks cannot exceed 500 characters").optional(),
});

export type StatusUpdateFormValues = z.infer<typeof statusUpdateSchema>;

export const interviewEventSchema = z.object({
  round_name: z.string().min(2, "Round name is required"),
  scheduled_at: z.string().min(1, "Date & time are required"),
  mode: z.enum(["ONLINE", "IN_PERSON", "PHONE"]),
  meeting_details: z.string().min(3, "Meeting link or venue is required"),
  remarks: z.string().optional(),
});

export type InterviewEventFormValues = z.infer<typeof interviewEventSchema>;
