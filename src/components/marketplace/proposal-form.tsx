"use client";

import { useActionState } from "react";
import { submitProposalAction } from "@/app/actions/marketplace";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export function ProposalForm({ jobId, currency }: { jobId: string; currency: string }) {
  const [state, formAction, pending] = useActionState(submitProposalAction, initialAuthActionState);

  return (
    <form className="proposal-form" action={formAction} noValidate>
      <input type="hidden" name="jobId" value={jobId} />
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}
      <div className="profile-field">
        <label htmlFor="proposal-cover-letter">Your proposal</label>
        <textarea id="proposal-cover-letter" name="coverLetter" rows={7} maxLength={4000} placeholder="Explain how you would approach this project, relevant experience, and what you will deliver." required aria-invalid={Boolean(state.fieldErrors?.coverLetter)} aria-describedby="proposal-cover-letter-error" />
        <FieldError id="proposal-cover-letter-error" message={state.fieldErrors?.coverLetter} />
      </div>
      <div className="proposal-fields-grid">
        <div className="profile-field">
          <label htmlFor="proposal-budget">Your proposed budget ({currency})</label>
          <input id="proposal-budget" name="proposedBudget" type="number" min="0.01" step="0.01" required placeholder="1200" aria-invalid={Boolean(state.fieldErrors?.proposedBudget)} aria-describedby="proposal-budget-error" />
          <FieldError id="proposal-budget-error" message={state.fieldErrors?.proposedBudget} />
        </div>
        <div className="profile-field">
          <label htmlFor="proposal-days">Estimated delivery (days)</label>
          <input id="proposal-days" name="estimatedDays" type="number" min="1" max="365" step="1" required placeholder="14" aria-invalid={Boolean(state.fieldErrors?.estimatedDays)} aria-describedby="proposal-days-error" />
          <FieldError id="proposal-days-error" message={state.fieldErrors?.estimatedDays} />
        </div>
      </div>
      <button className="button button-dark" type="submit" disabled={pending}>
        {pending ? "Sending proposal…" : "Send proposal"} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
