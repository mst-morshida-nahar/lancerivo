import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { GigForm } from "@/components/marketplace/gig-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Publish a Service",
  description: "Create a fixed-price freelance service on LANCERIVO.",
};

export default async function NewGigPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Service publishing is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("account_type")
    .eq("id", userId)
    .maybeSingle();

  if (profile?.account_type !== "freelancer" && profile?.account_type !== "both") {
    return (
      <section className="profile-page section-space">
        <div className="container">
          <div className="auth-unavailable">
            <h1>Freelancer access is required to publish a service.</h1>
            <p>Choose a Freelancer or Both account type in your profile settings to offer fixed-price services.</p>
            <Link className="button button-dark" href="/profile">Review your profile</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="gig-create-page section-space">
      <div className="container">
        <div className="job-create-heading">
          <p className="section-kicker">FREELANCER WORKSPACE / NEW SERVICE</p>
          <h1>Package your skills.<br /><span>Make the scope clear.</span></h1>
          <p>Create a service with a defined scope, fixed price, delivery estimate, and optional higher-tier packages.</p>
        </div>
        <GigForm/>
      </div>
    </section>
  );
}
