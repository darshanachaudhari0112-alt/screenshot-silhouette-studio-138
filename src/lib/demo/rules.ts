/** Workflow rules from the PRD. Pure functions so they can be tested. */
import {
  CONTRIBUTION_STAGES,
  NEED_CHECKS,
  type CompletionReport,
  type Contribution,
  type ContributionStage,
  type Expense,
  type Need,
  type Opportunity,
  type Organisation,
  type Project,
} from "./types";

export function nextStage(stage: ContributionStage): ContributionStage | null {
  return CONTRIBUTION_STAGES[CONTRIBUTION_STAGES.indexOf(stage) + 1] ?? null;
}

/** Stages that may only be recorded with a supporting document or reference. */
export function stageNeedsProof(stage: ContributionStage): boolean {
  return stage === "Transferred" || stage === "Received" || stage === "Utilised";
}

/** Who records the step into `to`: the giver, or the implementing partner receiving it. */
export function stageActor(to: ContributionStage): "donor" | "recipient" {
  return to === "Pledged" || to === "Transferred" ? "donor" : "recipient";
}

/** Returns why the contribution cannot move to `to`, or null when it can. */
export function stageError(from: ContributionStage, to: ContributionStage, proof: string) {
  if (nextStage(from) !== to) return `A contribution moves one stage at a time from ${from}.`;
  if (stageNeedsProof(to) && !proof.trim()) return `Add evidence before marking it ${to}.`;
  return null;
}

/** A need is published as Verified only after every mandatory check. */
export function verifyNeedError(need: Pick<Need, "checks">) {
  const missing = NEED_CHECKS.filter((c) => !need.checks.includes(c));
  return missing.length ? `Complete these checks first: ${missing.join(", ")}.` : null;
}

export function applyError(
  org: Pick<Organisation, "status"> | undefined,
  opportunity: Pick<Opportunity, "status" | "deadline">,
  today: string,
) {
  if (opportunity.status !== "Open" || opportunity.deadline < today)
    return "This opportunity is closed and cannot accept applications.";
  if (org?.status !== "Verified")
    return "Your organisation documents must be reviewed before you can apply.";
  return null;
}

/** A project is Completed only with all closure fields, or an authorised override with a reason. */
export function completionError(
  report: Omit<CompletionReport, "submittedAt"> | undefined,
  options: { isAdmin: boolean },
) {
  if (report?.overrideReason?.trim()) {
    return options.isAdmin ? null : "Only an administrator can override closure fields.";
  }
  const complete =
    report &&
    report.outcomeSummary.trim() &&
    report.beneficiaryFeedback.trim() &&
    report.lessons.trim() &&
    report.evidence.length > 0;
  return complete
    ? null
    : "Add the outcome summary, beneficiary feedback, lessons and completion evidence.";
}

const RECEIVED_STAGES: ContributionStage[] = ["Received", "Utilised", "Closed"];
const COMMITTED_STAGES: ContributionStage[] = ["Approved", "Transferred", ...RECEIVED_STAGES];

/** Money totals for a project, keeping pledged, committed, received and spent apart. */
export function projectTotals(
  projectId: string,
  contributions: Contribution[],
  expenses: Expense[],
) {
  const money = contributions.filter((c) => c.projectId === projectId && c.type === "Money");
  const sum = (stages: ContributionStage[]) =>
    money.filter((c) => stages.includes(c.stage)).reduce((total, c) => total + c.value, 0);
  const received = sum(RECEIVED_STAGES);
  const spent = expenses
    .filter((e) => e.projectId === projectId)
    .reduce((total, e) => total + e.amount, 0);
  return {
    pledged: sum(["Pledged"]),
    committed: sum(COMMITTED_STAGES),
    received,
    spent,
    balance: received - spent,
  };
}

const PUBLIC_STATUSES = ["Published", "Applications Open", "Active", "On Hold", "Completed"];

export function isPublicProject(project: Pick<Project, "status">) {
  return PUBLIC_STATUSES.includes(project.status);
}

/** The only need fields public pages may use: no names, phone numbers or submitter. */
export function toPublicNeed(need: Need) {
  return {
    id: need.id,
    title: need.title,
    description: need.description,
    category: need.category,
    taluka: need.taluka,
    village: need.village,
    beneficiaryType: need.beneficiaryType,
    beneficiaryCount: need.beneficiaryCount,
    urgency: need.urgency,
    estimatedCost: need.estimatedCost,
    supportTypes: need.supportTypes,
    verifiedAt: need.verifiedAt,
  };
}

export function publicNeeds(needs: Need[]) {
  return needs.filter((n) => n.status === "Verified" && n.consentPublic).map(toPublicNeed);
}
