export interface MarketplaceValidationResult<T> {
  values: T | null;
  errors: Record<string, string>;
}

export interface JobInputValues {
  title: string;
  description: string;
  category: string;
  budgetType: "fixed" | "hourly";
  budgetMin: number;
  budgetMax: number;
  currency: string;
  workplace: "remote" | "onsite" | "hybrid";
}

export interface ProposalInputValues {
  coverLetter: string;
  proposedBudget: number;
  estimatedDays: number;
}

export function validateJobInput(input?: Record<string, unknown>): MarketplaceValidationResult<JobInputValues>;
export function validateProposalInput(input?: Record<string, unknown>): MarketplaceValidationResult<ProposalInputValues>;
