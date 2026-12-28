import { describe, expect, it } from "vitest";

import {
  applyError,
  completionError,
  projectTotals,
  publicNeeds,
  stageError,
  verifyNeedError,
} from "../lib/demo/rules";
import { seed } from "../lib/demo/seed";
import { NEED_CHECKS, type Contribution } from "../lib/demo/types";

describe("workflow rules", () => {
  it("does not mark a contribution Received without evidence", () => {
    expect(stageError("Transferred", "Received", "")).not.toBeNull();
    expect(stageError("Transferred", "Received", "receipt.pdf")).toBeNull();
    expect(stageError("Pledged", "Received", "receipt.pdf")).not.toBeNull();
  });

  it("does not verify a need until every mandatory check is done", () => {
    expect(verifyNeedError({ checks: NEED_CHECKS.slice(1) })).not.toBeNull();
    expect(verifyNeedError({ checks: [...NEED_CHECKS] })).toBeNull();
  });

  it("refuses applications to closed or expired opportunities", () => {
    const org = { status: "Verified" as const };
    expect(applyError(org, { status: "Closed", deadline: "2027-02-01" }, "2027-01-01")).not.toBeNull();
    expect(applyError(org, { status: "Open", deadline: "2026-12-01" }, "2027-01-01")).not.toBeNull();
    expect(applyError(org, { status: "Open", deadline: "2027-02-01" }, "2027-01-01")).toBeNull();
  });

  it("completes a project only with closure fields or an administrator override with a reason", () => {
    expect(completionError(undefined, { isAdmin: false })).not.toBeNull();
    const override = {
      outcomeSummary: "",
      beneficiaryFeedback: "",
      lessons: "",
      evidence: [],
      overrideReason: "Partner closed early",
    };
    expect(completionError(override, { isAdmin: false })).not.toBeNull();
    expect(completionError(override, { isAdmin: true })).toBeNull();
  });

  it("keeps pledged money out of received totals", () => {
    const base = { projectId: "p", type: "Money" } as Contribution;
    const totals = projectTotals(
      "p",
      [
        { ...base, stage: "Pledged", value: 500 },
        { ...base, stage: "Received", value: 300 },
      ],
      [],
    );
    expect(totals.pledged).toBe(500);
    expect(totals.received).toBe(300);
  });

  it("never exposes names or phone numbers on public needs", () => {
    const list = publicNeeds(seed().needs);
    expect(list.length).toBeGreaterThan(0);
    for (const need of list) {
      expect(need).not.toHaveProperty("contactName");
      expect(need).not.toHaveProperty("contactPhone");
      expect(need).not.toHaveProperty("submittedBy");
    }
  });
});
