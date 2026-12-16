"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/actions/auth";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export interface ProfileFormValues {
  display_name: string;
  handle: string | null;
  headline: string | null;
  country_code: string | null;
  bio: string;
  skills: string[];
  portfolio_url: string | null;
}

export function ProfileForm({ profile }: { profile: ProfileFormValues }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialAuthActionState);

  return (
    <form className="profile-editor" action={formAction} noValidate>
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}

      <div className="profile-form-grid">
        <div className="profile-field">
          <label htmlFor="profile-display-name">Display name</label>
          <input id="profile-display-name" name="displayName" defaultValue={profile.display_name} maxLength={80} required aria-invalid={Boolean(state.fieldErrors?.displayName)} aria-describedby="profile-display-name-error" />
          <FieldError id="profile-display-name-error" message={state.fieldErrors?.displayName} />
        </div>
        <div className="profile-field">
          <label htmlFor="profile-handle">Profile handle</label>
          <div className="handle-input"><span>@</span><input id="profile-handle" name="handle" defaultValue={profile.handle ?? ""} maxLength={24} placeholder="your-name" aria-invalid={Boolean(state.fieldErrors?.handle)} aria-describedby="profile-handle-error" /></div>
          <FieldError id="profile-handle-error" message={state.fieldErrors?.handle} />
        </div>
        <div className="profile-field profile-field-wide">
          <label htmlFor="profile-headline">Professional headline</label>
          <input id="profile-headline" name="headline" defaultValue={profile.headline ?? ""} maxLength={120} placeholder="What do you do best?" aria-invalid={Boolean(state.fieldErrors?.headline)} aria-describedby="profile-headline-error" />
          <FieldError id="profile-headline-error" message={state.fieldErrors?.headline} />
        </div>
        <div className="profile-field">
          <label htmlFor="profile-country">Country code</label>
          <input id="profile-country" name="countryCode" defaultValue={profile.country_code ?? ""} maxLength={2} placeholder="US" aria-invalid={Boolean(state.fieldErrors?.countryCode)} aria-describedby="profile-country-error" />
          <FieldError id="profile-country-error" message={state.fieldErrors?.countryCode} />
          <span className="field-hint">Two-letter code, for example US, GB, or BD.</span>
        </div>
        <div className="profile-field profile-field-wide">
          <label htmlFor="profile-bio">About you</label>
          <textarea id="profile-bio" name="bio" defaultValue={profile.bio} rows={5} maxLength={1600} placeholder="Introduce yourself, your experience, and the kind of work you enjoy." aria-invalid={Boolean(state.fieldErrors?.bio)} aria-describedby="profile-bio-error" />
          <FieldError id="profile-bio-error" message={state.fieldErrors?.bio} />
        </div>
        <div className="profile-field profile-field-wide">
          <label htmlFor="profile-skills">Skills</label>
          <input id="profile-skills" name="skills" defaultValue={profile.skills.join(", ")} placeholder="Figma, React, Copywriting" aria-invalid={Boolean(state.fieldErrors?.skills)} aria-describedby="profile-skills-error" />
          <FieldError id="profile-skills-error" message={state.fieldErrors?.skills} />
          <span className="field-hint">Separate skills with commas. Add up to 20.</span>
        </div>
        <div className="profile-field profile-field-wide">
          <label htmlFor="profile-portfolio">Portfolio or website</label>
          <input id="profile-portfolio" name="portfolioUrl" type="url" defaultValue={profile.portfolio_url ?? ""} placeholder="https://yourportfolio.com" aria-invalid={Boolean(state.fieldErrors?.portfolioUrl)} aria-describedby="profile-portfolio-error" />
          <FieldError id="profile-portfolio-error" message={state.fieldErrors?.portfolioUrl} />
        </div>
      </div>

      <div className="profile-form-actions">
        <span className="field-hint">Your profile visibility is controlled by your account settings.</span>
        <button className="button button-dark" type="submit" disabled={pending}>
          {pending ? "Saving profile…" : "Save profile"} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
