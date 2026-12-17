"use client";

import { useActionState } from "react";
import { createGigAction, updateGigAction } from "@/app/actions/marketplace";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export interface GigPackageFormValue {
  tier: "basic" | "standard" | "premium";
  title: string;
  description: string;
  price: number;
  currency: string;
  delivery_days: number;
  revisions: number;
}

export interface GigFormValues {
  title: string;
  description: string;
  category: string;
  tags: string[];
  packages: GigPackageFormValue[];
}

interface GigFormProps {
  gigId?: string;
  initialValues?: GigFormValues;
}

const PACKAGE_TIERS = [
  { tier: "basic", label: "Basic", note: "A focused starter service." },
  { tier: "standard", label: "Standard", note: "More depth and deliverables." },
  { tier: "premium", label: "Premium", note: "Your most complete package." },
] as const;

function packageValue(packages: GigPackageFormValue[], tier: string) {
  return packages.find((item) => item.tier === tier);
}

export function GigForm({ gigId, initialValues }: GigFormProps) {
  const action = gigId ? updateGigAction : createGigAction;
  const [state, formAction, pending] = useActionState(action, initialAuthActionState);

  return (
    <form className="gig-form" action={formAction} noValidate>
      {gigId ? <input type="hidden" name="gigId" value={gigId}/> : null}
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}

      <div className="gig-form-section">
        <div className="gig-form-section-heading">
          <span className="gig-form-step">01 / SERVICE DETAILS</span>
          <h2>What will you deliver?</h2>
          <p>Write a clear service title and scope so clients know exactly what they can order.</p>
        </div>
        <div className="job-form-grid">
          <div className="profile-field job-form-wide">
            <label htmlFor="gig-title">Service title</label>
            <input id="gig-title" name="title" defaultValue={initialValues?.title ?? ""} maxLength={120} placeholder="e.g. I will design a conversion-focused SaaS landing page" required aria-invalid={Boolean(state.fieldErrors?.title)} aria-describedby="gig-title-error"/>
            <FieldError id="gig-title-error" message={state.fieldErrors?.title}/>
          </div>
          <div className="profile-field">
            <label htmlFor="gig-category">Category</label>
            <select id="gig-category" name="category" defaultValue={initialValues?.category ?? "Design & Creative"}>
              <option>Development & IT</option>
              <option>Design & Creative</option>
              <option>Writing & Translation</option>
              <option>Video & Animation</option>
              <option>Sales & Marketing</option>
              <option>Business Support</option>
            </select>
            <FieldError id="gig-category-error" message={state.fieldErrors?.category}/>
          </div>
          <div className="profile-field">
            <label htmlFor="gig-tags">Search tags</label>
            <input id="gig-tags" name="tags" defaultValue={initialValues?.tags.join(", ") ?? ""} placeholder="SaaS, UI Design, WordPress"/>
            <span className="field-hint">Use up to 10 comma-separated keywords.</span>
            <FieldError id="gig-tags-error" message={state.fieldErrors?.tags}/>
          </div>
          <div className="profile-field job-form-wide">
            <label htmlFor="gig-description">Service description</label>
            <textarea id="gig-description" name="description" rows={6} maxLength={4000} defaultValue={initialValues?.description ?? ""} placeholder="Explain your process, what the client receives, what you need from them, and what is outside the scope." required aria-invalid={Boolean(state.fieldErrors?.description)} aria-describedby="gig-description-error"/>
            <FieldError id="gig-description-error" message={state.fieldErrors?.description}/>
          </div>
        </div>
      </div>

      <div className="gig-form-section">
        <div className="gig-form-section-heading">
          <span className="gig-form-step">02 / PACKAGE PRICING</span>
          <h2>Build your packages.</h2>
          <p>Basic is required. Standard and Premium are optional. Each package has a fixed scope, price, delivery time, and revision allowance.</p>
        </div>
        <div className="gig-package-editor-grid">
          {PACKAGE_TIERS.map((tier) => {
            const value = packageValue(initialValues?.packages ?? [], tier.tier);
            const prefix = "package" + tier.tier[0].toUpperCase() + tier.tier.slice(1);
            const required = tier.tier === "basic";
            return (
              <section className={"gig-package-editor gig-package-editor-" + tier.tier} key={tier.tier}>
                <div className="gig-package-editor-top">
                  <span>{tier.label}</span>
                  <span>{required ? "REQUIRED" : "OPTIONAL"}</span>
                </div>
                <p>{tier.note}</p>
                <div className="profile-field">
                  <label htmlFor={prefix + "Title"}>Package title</label>
                  <input id={prefix + "Title"} name={prefix + "Title"} defaultValue={value?.title ?? ""} maxLength={80} placeholder={required ? "Starter website" : "Expanded website"} required={required}/>
                </div>
                <div className="profile-field">
                  <label htmlFor={prefix + "Description"}>What's included</label>
                  <textarea id={prefix + "Description"} name={prefix + "Description"} defaultValue={value?.description ?? ""} rows={3} maxLength={1000} placeholder="Describe the exact deliverables." required={required}/>
                </div>
                <div className="profile-field">
                  <label htmlFor={prefix + "Price"}>Fixed price</label>
                  <div className="gig-price-input">
                    <input id={prefix + "Price"} name={prefix + "Price"} type="number" min="0.01" max="1000000" step="0.01" defaultValue={value?.price ?? ""} placeholder="120" required={required}/>
                    <select name={prefix + "Currency"} aria-label={tier.label + " package currency"} defaultValue={value?.currency ?? "USD"}>
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                      <option value="CAD">CAD</option>
                      <option value="EUR">EUR</option>
                      <option value="BDT">BDT</option>
                    </select>
                  </div>
                </div>
                <div className="gig-package-small-grid">
                  <div className="profile-field">
                    <label htmlFor={prefix + "DeliveryDays"}>Delivery days</label>
                    <input id={prefix + "DeliveryDays"} name={prefix + "DeliveryDays"} type="number" min="1" max="365" step="1" defaultValue={value?.delivery_days ?? ""} placeholder="5" required={required}/>
                  </div>
                  <div className="profile-field">
                    <label htmlFor={prefix + "Revisions"}>Revisions</label>
                    <input id={prefix + "Revisions"} name={prefix + "Revisions"} type="number" min="0" max="99" step="1" defaultValue={value?.revisions ?? ""} placeholder="2" required={required}/>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
        <FieldError id="gig-packages-error" message={state.fieldErrors?.packages}/>
      </div>

      <div className="gig-form-actions">
        <span className="field-hint">Your service is published after at least one valid Basic package is saved. You can pause it later.</span>
        <button className="button button-dark" type="submit" disabled={pending}>
          {pending ? (gigId ? "Saving service…" : "Publishing service…") : (gigId ? "Save service" : "Publish service")} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
