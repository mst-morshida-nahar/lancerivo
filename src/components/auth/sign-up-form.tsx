"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction } from "@/app/actions/auth";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialAuthActionState);

  return (
    <div className="auth-card">
      <div className="auth-card-heading">
        <span className="auth-step">YOUR NEXT CHAPTER STARTS HERE</span>
        <h1>Make space for<br /><span>better work.</span></h1>
        <p>Create one account to hire, freelance, or do both on LANCERIVO.</p>
      </div>
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}
      <form className="auth-form" action={formAction} noValidate>
        <label htmlFor="sign-up-name">Full name</label>
        <input id="sign-up-name" name="fullName" type="text" autoComplete="name" placeholder="Your name" required maxLength={80} aria-invalid={Boolean(state.fieldErrors?.fullName)} aria-describedby="sign-up-name-error" />
        <FieldError id="sign-up-name-error" message={state.fieldErrors?.fullName} />

        <label htmlFor="sign-up-email">Email address</label>
        <input id="sign-up-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby="sign-up-email-error" />
        <FieldError id="sign-up-email-error" message={state.fieldErrors?.email} />

        <label htmlFor="sign-up-password">Password</label>
        <input id="sign-up-password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required aria-invalid={Boolean(state.fieldErrors?.password)} aria-describedby="sign-up-password-error" />
        <FieldError id="sign-up-password-error" message={state.fieldErrors?.password} />

        <label htmlFor="sign-up-account-type">How will you use LANCERIVO?</label>
        <select id="sign-up-account-type" name="accountType" defaultValue="freelancer" required aria-invalid={Boolean(state.fieldErrors?.accountType)} aria-describedby="sign-up-account-type-error">
          <option value="freelancer">I want to offer my skills</option>
          <option value="client">I want to hire talent</option>
          <option value="both">Both — I hire and freelance</option>
        </select>
        <FieldError id="sign-up-account-type-error" message={state.fieldErrors?.accountType} />

        <button className="button button-dark auth-submit" type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Create account"} <span aria-hidden="true">↗</span>
        </button>
      </form>
      <p className="auth-legal">By creating an account, you agree to use LANCERIVO responsibly and provide accurate profile information.</p>
      <p className="auth-switch">Already have an account? <Link href="/sign-in">Sign in</Link></p>
    </div>
  );
}
