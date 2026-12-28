/** Data shapes for the Phase 1 prototype. Everything here is made-up sample data. */

export const TALUKAS = [
  "Jalgaon",
  "Bhusawal",
  "Chalisgaon",
  "Amalner",
  "Chopda",
  "Raver",
  "Yawal",
  "Pachora",
  "Jamner",
  "Erandol",
  "Parola",
  "Bhadgaon",
  "Dharangaon",
  "Muktainagar",
  "Bodwad",
] as const;

export const CATEGORIES = [
  "Water and sanitation",
  "Education and digital inclusion",
  "Healthcare and nutrition",
  "Agriculture and livelihoods",
  "Women empowerment",
  "Youth skills and employment",
  "Environment",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SUPPORT_TYPES = [
  "Funds",
  "Equipment / materials",
  "Services",
  "Volunteers",
  "Technical expertise",
] as const;

export const BENEFICIARY_TYPES = [
  "School",
  "Village / Gram Panchayat",
  "Health facility",
  "Self-help group",
  "Farmer group",
  "Community group",
] as const;

export type Role = "beneficiary" | "ngo" | "corporate" | "donor" | "volunteer" | "admin";

export type User = {
  id: string;
  name: string;
  contact: string;
  role: Role;
  orgId?: string | undefined;
  status: "Active" | "Suspended";
  joined: string;
};

export type NeedStatus =
  | "Submitted"
  | "Under Review"
  | "Need More Information"
  | "Verified"
  | "Not Approved";

export const NEED_CHECKS = [
  "Details are complete",
  "Location confirmed",
  "Evidence reviewed",
  "Duplicates checked",
  "Consent recorded",
] as const;

export type Need = {
  id: string;
  title: string;
  description: string;
  category: Category;
  taluka: string;
  village: string;
  beneficiaryType: string;
  beneficiaryCount: number;
  urgency: "Low" | "Medium" | "High";
  estimatedCost: number;
  supportTypes: string[];
  evidence: string[];
  consentPublic: boolean;
  status: NeedStatus;
  submittedBy: string;
  /** Private: never shown on public pages. */
  contactName: string;
  /** Private: never shown on public pages. */
  contactPhone: string;
  assistedBy?: string | undefined;
  checks: string[];
  reason?: string | undefined;
  question?: string | undefined;
  answer?: string | undefined;
  flagged?: boolean | undefined;
  createdAt: string;
  verifiedAt?: string | undefined;
};

export type OrgDocument = {
  id: string;
  name: string;
  fileName: string;
  status: "Pending" | "Reviewed" | "Rejected" | "More information";
  note?: string | undefined;
  reviewedAt?: string | undefined;
  uploadedAt: string;
};

export type OrgStatus = "Draft" | "Pending" | "Verified" | "Rejected";

export type Organisation = {
  id: string;
  type: "NGO" | "Company" | "Business";
  legalName: string;
  registration: string;
  address: string;
  taluka: string;
  contactEmail: string;
  website: string;
  sectors: Category[];
  status: OrgStatus;
  documents: OrgDocument[];
  reason?: string | undefined;
  /** Corporate CSR preferences. */
  focusTalukas?: string[] | undefined;
  budgetMin?: number | undefined;
  budgetMax?: number | undefined;
};

export type ProjectStatus =
  | "Submitted"
  | "Published"
  | "Applications Open"
  | "Active"
  | "On Hold"
  | "Completed"
  | "Rejected";

export type Milestone = {
  id: string;
  title: string;
  due: string;
  status: "Planned" | "In progress" | "Done";
};

export type ProgressUpdate = {
  id: string;
  date: string;
  text: string;
  percent: number;
  blockers: string;
  nextSteps: string;
  files: string[];
};

export type Metric = {
  id: string;
  indicator: string;
  unit: string;
  baseline: number;
  target: number;
  actual: number;
};

export type CompletionReport = {
  outcomeSummary: string;
  beneficiaryFeedback: string;
  lessons: string;
  evidence: string[];
  submittedAt: string;
  overrideReason?: string | undefined;
};

export type Project = {
  id: string;
  needId?: string | undefined;
  ngoId: string;
  title: string;
  summary: string;
  category: Category;
  taluka: string;
  village: string;
  beneficiaryType: string;
  beneficiaryCount: number;
  budget: number;
  supportTypes: string[];
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  holdReason?: string | undefined;
  verifiedOn?: string | undefined;
  milestones: Milestone[];
  updates: ProgressUpdate[];
  metrics: Metric[];
  report?: CompletionReport | undefined;
};

export type Opportunity = {
  id: string;
  companyId: string;
  title: string;
  theme: Category;
  geography: string;
  budgetMin: number;
  budgetMax: number;
  eligibility: string;
  deadline: string;
  questions: string;
  status: "Open" | "Closed";
};

export type ApplicationStatus =
  | "Draft"
  | "Submitted"
  | "Under Review"
  | "Clarification"
  | "Shortlisted"
  | "Approved"
  | "Rejected"
  | "Withdrawn";

export type Application = {
  id: string;
  opportunityId: string;
  ngoId: string;
  projectId?: string | undefined;
  title: string;
  narrative: string;
  budget: number;
  milestones: string;
  team: string;
  experience: string;
  status: ApplicationStatus;
  score?: number | undefined;
  history: { date: string; by: string; text: string }[];
};

export const CONTRIBUTION_STAGES = [
  "Interested",
  "Pledged",
  "Approved",
  "Transferred",
  "Received",
  "Utilised",
  "Closed",
] as const;
export type ContributionStage = (typeof CONTRIBUTION_STAGES)[number];

export const CONTRIBUTION_TYPES = [
  "Money",
  "Goods",
  "Service",
  "Volunteer time",
  "Expertise",
] as const;

export type Contribution = {
  id: string;
  projectId: string;
  donorId: string;
  donorName: string;
  donorKind: "CSR" | "Voluntary";
  type: (typeof CONTRIBUTION_TYPES)[number];
  description: string;
  value: number;
  stage: ContributionStage;
  date: string;
  history: { stage: ContributionStage; date: string; by: string; proof?: string | undefined }[];
};

export type Offer = {
  id: string;
  ownerId: string;
  ownerName: string;
  type: "Goods" | "Service" | "Expertise";
  item: string;
  quantity: string;
  value: number;
  taluka: string;
  status: "Listed" | "Withdrawn";
  date: string;
};

export type Expense = {
  id: string;
  projectId: string;
  date: string;
  category: string;
  vendor: string;
  amount: number;
  receipt: string;
  review: "Pending" | "Reviewed" | "Query raised";
};

export type VolunteerSignup = {
  userId: string;
  name: string;
  status: "Applied" | "Accepted" | "Declined";
  attendance: "Pending" | "Attended" | "Absent";
  feedback?: string | undefined;
};

export type VolunteerRole = {
  id: string;
  ngoId: string;
  projectId: string;
  title: string;
  skills: string;
  date: string;
  location: string;
  capacity: number;
  signups: VolunteerSignup[];
};

export type CaseRecord = {
  id: string;
  kind: "Contact" | "Concern" | "Complaint" | "Feedback";
  userId?: string | undefined;
  name: string;
  contact: string;
  projectId?: string | undefined;
  subject: string;
  message: string;
  severity: "Low" | "Medium" | "High";
  status: "Open" | "In review" | "Escalated" | "Closed";
  createdAt: string;
  notes: { date: string; text: string }[];
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  detail: string;
};

export type Faq = { id: string; question: string; answer: string };

export type VolunteerProfile = {
  skills: string;
  taluka: string;
  availability: string;
};

export type Database = {
  users: User[];
  orgs: Organisation[];
  needs: Need[];
  projects: Project[];
  opportunities: Opportunity[];
  applications: Application[];
  contributions: Contribution[];
  offers: Offer[];
  expenses: Expense[];
  volunteerRoles: VolunteerRole[];
  volunteerProfiles: Record<string, VolunteerProfile>;
  shortlist: { companyId: string; projectId: string }[];
  cases: CaseRecord[];
  audit: AuditEvent[];
  faqs: Faq[];
  announcement: string;
};
