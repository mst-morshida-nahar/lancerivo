import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your LANCERIVO account.",
};

interface SignInPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const initialMessage = params.error === "confirmation"
    ? "We could not verify that confirmation link. Request a new email or try signing in."
    : undefined;

  return (
    <section className="auth-page section-space">
      <div className="container auth-page-grid auth-page-grid-centered">
        <div className="auth-aside">
          <span className="auth-aside-number">L / 02</span>
          <h2>Your work<br /><span>is waiting.</span></h2>
          <p>Pick up where you left off: your projects, your services, and the people you work with.</p>
          <div className="auth-aside-line"><span></span> YOUR WORKSPACE, IN ONE PLACE</div>
        </div>
        <SignInForm initialMessage={initialMessage} />
      </div>
    </section>
  );
}
