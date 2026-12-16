"use client";

import { useActionState } from "react";
import { createJobAction } from "@/app/actions/marketplace";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export function JobForm() {
  const [state, formAction, pending] = useActionState(createJobAction, initialAuthActionState);

  return (
    <form className="job-form" action={formAction} noValidate>
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}
      <div className="job-form-grid">
        <div className="profile-field job-form-wide">
          <label htmlFor="job-title">Job title</label>
          <input id="job-title" name="title" maxLength={120} placeholder="e.g. Build a responsive e-commerce storefront" required aria-invalid={Boolean(state.fieldErrors?.title)} aria-describedby="job-title-error" />
          <FieldError id="job-title-error" message={state.fieldErrors?.title} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-category">Category</label>
          <select id="job-category" name="category" defaultValue="Development & IT">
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
          <select id="job-workplace" name="workplace" defaultValue="remote">
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
          <FieldError id="job-workplace-error" message={state.fieldErrors?.workplace} />
        </div>
        <div className="profile-field job-form-wide">
          <label htmlFor="job-description">Project brief</label>
          <textarea id="job-description" name="description" rows={7} maxLength={5000} placeholder="Describe the goals, deliverables, skills needed, and what success looks like." required aria-invalid={Boolean(state.fieldErrors?.description)} aria-describedby="job-description-error" />
          <FieldError id="job-description-error" message={state.fieldErrors?.description} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-budget-type">Budget type</label>
          <select id="job-budget-type" name="budgetType" defaultValue="fixed">
            <option value="fixed">Fixed price</option>
            <option value="hourly">Hourly</option>
          </select>
        </div>
        <div className="profile-field">
          <label htmlFor="job-currency">Currency</label>
          <select id="job-currency" name="currency" defaultValue="USD">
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
          <input id="job-budget-min" name="budgetMin" type="number" min="1" step="0.01" placeholder="500" required aria-invalid={Boolean(state.fieldErrors?.budgetMin)} aria-describedby="job-budget-min-error" />
          <FieldError id="job-budget-min-error" message={state.fieldErrors?.budgetMin} />
        </div>
        <div className="profile-field">
          <label htmlFor="job-budget-max">Maximum budget</label>
          <input id="job-budget-max" name="budgetMax" type="number" min="1" step="0.01" placeholder="1500" required aria-invalid={Boolean(state.fieldErrors?.budgetMax)} aria-describedby="job-budget-max-error" />
          <FieldError id="job-budget-max-error" message={state.fieldErrors?.budgetMax} />
        </div>
      </div>
      <div className="job-form-actions">
        <span className="field-hint">Your job will be published immediately and can be closed from its detail page.</span>
        <button className="button button-dark" type="submit" disabled={pending}>
          {pending ? "Publishing job…" : "Publish job"} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
