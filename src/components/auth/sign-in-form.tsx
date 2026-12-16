"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "@/app/actions/auth";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

interface SignInFormProps {
  initialMessage?: string;
}

export function SignInForm({ initialMessage }: SignInFormProps) {
  const [state, formAction, pending] = useActionState(signInAction, initialAuthActionState);

  return (
    <div className="auth-card">
      <div className="auth-card-heading">
        <span className="auth-step">WELCOME BACK</span>
        <h1>Sign in to<br /><span>move work forward.</span></h1>
        <p>Access your projects, services, and conversations in one place.</p>
      </div>
      {initialMessage ? <p className="form-message form-message-error" role="alert">{initialMessage}</p> : null}
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}
      <form className="auth-form" action={formAction} noValidate>
        <label htmlFor="sign-in-email">Email address</label>
        <input id="sign-in-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby="sign-in-email-error" />
        <FieldError id="sign-in-email-error" message={state.fieldErrors?.email} />

        <div className="field-heading-row">
          <label htmlFor="sign-in-password">Password</label>
          <Link href="/sign-up">Create an account</Link>
        </div>
        <input id="sign-in-password" name="password" type="password" autoComplete="current-password" placeholder="Your password" required aria-invalid={Boolean(state.fieldErrors?.password)} aria-describedby="sign-in-password-error" />
        <FieldError id="sign-in-password-error" message={state.fieldErrors?.password} />

        <button className="button button-dark auth-submit" type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"} <span aria-hidden="true">↗</span>
        </button>
      </form>
      <p className="auth-switch">New to LANCERIVO? <Link href="/sign-up">Create your account</Link></p>
    </div>
  );
}
