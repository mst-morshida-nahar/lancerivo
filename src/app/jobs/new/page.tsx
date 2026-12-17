import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JobForm } from "@/components/marketplace/job-form";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Post a Job",
  description: "Publish a project brief and invite freelancers to apply.",
};

export default async function NewJobPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Job posting is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data: profile } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
  if (profile?.account_type !== "client" && profile?.account_type !== "both") {
    return (
      <section className="profile-page section-space">
        <div className="container">
          <div className="auth-unavailable">
            <h1>Client access is required to post a job.</h1>
            <p>Your current account is set up for freelancing. Choose the Client or Both account type in your profile settings to publish projects.</p>
            <Link className="button button-dark" href="/profile">Review your profile</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="job-create-page section-space">
      <div className="container">
        <div className="job-create-heading">
          <p className="section-kicker">CLIENT WORKSPACE / NEW PROJECT</p>
          <h1>Give good talent<br /><span>a clear brief.</span></h1>
          <p>Explain the outcome, define the budget, and publish a project freelancers can respond to.</p>
        </div>
        <JobForm />
      </div>
    </section>
  );
}
