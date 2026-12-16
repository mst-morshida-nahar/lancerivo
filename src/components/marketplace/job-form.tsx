"use client";

import { useActionState } from "react";
import { createJobAction, updateJobAction } from "@/app/actions/marketplace";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export interface JobFormValues {
  title: string;
  description: string;
  category: string;
  budget_type: "fixed" | "hourly";
  budget_min: number;
  budget_max: number;
  currency: string;
  workplace: "remote" | "onsite" | "hybrid";
}

interface JobFormProps {
  jobId?: string;
  initialValues?: JobFormValues;
}

export function JobForm({ jobId, initialValues }: JobFormProps) {
  const action = jobId ? updateJobAction : createJobAction;
  const [state, formAction, pending] = useActionState(action, initialAuthActionState);

  return (
    <form className="job-form" action={formAction} noValidate>
      {jobId ? <input type="hidden" name="jobId" value={jobId}/> : null}
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}
      <div className="job-form-grid">
        <div className="profile-field job-form-wide">
          <label htmlFor="job-title">Job title</label>
          <input id="job-title" name="title" defaultValue={initialValues?.title ?? ""} maxLength={120} placeholder="e.g. Build a responsive e-commerce storefront" required aria-invalid={Boolean(state.fieldErrors?.title)} aria-describedby="job-title-error" />
          <FieldError id="job-title-error" message={state.fieldErrors?.title} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-category">Category</label>
          <select id="job-category" name="category" defaultValue={initialValues?.category ?? "Development & IT"}>
            <option>Development & IT</option>
            <option>Design & Creative</option>
            <option>Writing & Translation</option>
            <option>Video & Animation</option>
            <option>Sales & Marketing</option>
            <option>Business Support</option>
          </select>
          <FieldError id="job-category-error" message={state.fieldErrors?.category} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-workplace">Work arrangement</label>
          <select id="job-workplace" name="workplace" defaultValue={initialValues?.workplace ?? "remote"}>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
          <FieldError id="job-workplace-error" message={state.fieldErrors?.workplace} />
        </div>
        <div className="profile-field job-form-wide">
          <label htmlFor="job-description">Project brief</label>
          <textarea id="job-description" name="description" rows={7} maxLength={5000} defaultValue={initialValues?.description ?? ""} placeholder="Describe the goals, deliverables, skills needed, and what success looks like." required aria-invalid={Boolean(state.fieldErrors?.description)} aria-describedby="job-description-error" />
          <FieldError id="job-description-error" message={state.fieldErrors?.description} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-budget-type">Budget type</label>
          <select id="job-budget-type" name="budgetType" defaultValue={initialValues?.budget_type ?? "fixed"}>
            <option value="fixed">Fixed price</option>
            <option value="hourly">Hourly</option>
          </select>
        </div>
        <div className="profile-field">
          <label htmlFor="job-currency">Currency</label>
          <select id="job-currency" name="currency" defaultValue={initialValues?.currency ?? "USD"}>
            <option value="USD">USD — US Dollar</option>
            <option value="GBP">GBP — British Pound</option>
            <option value="CAD">CAD — Canadian Dollar</option>
            <option value="EUR">EUR — Euro</option>
            <option value="BDT">BDT — Bangladeshi Taka</option>
          </select>
          <FieldError id="job-currency-error" message={state.fieldErrors?.currency} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-budget-min">Minimum budget</label>
          <input id="job-budget-min" name="budgetMin" type="number" min="1" step="0.01" defaultValue={initialValues?.budget_min ?? ""} placeholder="500" required aria-invalid={Boolean(state.fieldErrors?.budgetMin)} aria-describedby="job-budget-min-error" />
          <FieldError id="job-budget-min-error" message={state.fieldErrors?.budgetMin} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-budget-max">Maximum budget</label>
          <input id="job-budget-max" name="budgetMax" type="number" min="1" step="0.01" defaultValue={initialValues?.budget_max ?? ""} placeholder="1500" required aria-invalid={Boolean(state.fieldErrors?.budgetMax)} aria-describedby="job-budget-max-error" />
          <FieldError id="job-budget-max-error" message={state.fieldErrors?.budgetMax} />
        </div>
      </div>
      <div className="job-form-actions">
        <span className="field-hint">{jobId ? "Changes will update the job details shown to freelancers." : "Your job will be published immediately and can be closed from its detail page."}</span>
        <button className="button button-dark" type="submit" disabled={pending}>
          {pending ? (jobId ? "Saving changes…" : "Publishing job…") : (jobId ? "Save changes" : "Publish job")} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
