import type { JobInputValues, ProposalInputValues } from "./marketplace-validation.mjs";

export function mapJobRecordForInsert(clientId: string, values: JobInputValues): {
  client_id: string;
  title: string;
  description: string;
  category: string;
  budget_type: "fixed" | "hourly";
  budget_min: number;
  budget_max: number;
  currency: string;
  workplace: "remote" | "onsite" | "hybrid";
};

export function mapProposalRecordForInsert(jobId: string, freelancerId: string, values: ProposalInputValues): {
  job_id: string;
  freelancer_id: string;
  cover_letter: string;
  proposed_budget: number;
  estimated_days: number;
};
