import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { signOutAction } from "@/app/actions/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface DashboardProfile {
  display_name: string;
  account_type: "client" | "freelancer" | "both";
  headline: string | null;
  handle: string | null;
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Your dashboard is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name,account_type,headline,handle")
    .eq("id", userId)
    .maybeSingle();

  const member = profile as DashboardProfile | null;
  const accountLabel = member?.account_type === "both"
    ? "Client & Freelancer"
    : member?.account_type === "client" ? "Client" : "Freelancer";

  return (
    <section className="dashboard-page section-space">
      <div className="container">
        <div className="dashboard-heading">
          <div>
            <p className="section-kicker">YOUR WORKSPACE</p>
            <h1>Welcome back,<br /><span>{member?.display_name ?? "LANCERIVO member"}.</span></h1>
            <p>Keep your profile current while the marketplace tools come online.</p>
          </div>
          <div className="dashboard-actions">
            {member?.account_type === "client" || member?.account_type === "both" ? (
              <Link className="button button-dark" href="/jobs/new">Post a job <span aria-hidden="true">↗</span></Link>
            ) : null}
            <form action={signOutAction}>
              <button className="button button-outline" type="submit">Sign out</button>
            </form>
          </div>
        </div>
        <div className="dashboard-grid">
          <article className="dashboard-profile-panel">
            <p className="section-kicker">YOUR PROFILE</p>
            <h2>{member?.headline || "Make your skills easy to discover."}</h2>
            <div className="dashboard-meta">
              <span>{accountLabel}</span>
              {member?.handle ? <span>@{member.handle}</span> : null}
            </div>
            <Link className="button button-dark" href="/profile">Edit your profile <span aria-hidden="true">↗</span></Link>
          </article>
          <article className="dashboard-next-panel">
            <span className="dashboard-card-index">01 / PROJECTS</span>
            <h2>Find your next opportunity.</h2>
            <p>Explore open jobs and submit a proposal when a project fits your skills.</p>
            <Link className="text-link" href="/jobs">Explore jobs <span aria-hidden="true">→</span></Link>
          </article>
          <article className="dashboard-next-panel dashboard-next-panel-lime">
            <span className="dashboard-card-index">02 / SERVICES</span>
            <h2>Discover specialist services.</h2>
            <p>Browse the service catalogue as freelancers publish their first offers.</p>
            <Link className="text-link" href="/gigs">Explore services <span aria-hidden="true">→</span></Link>
          </article>
        </div>
        <p className="dashboard-note">Job posting and proposals require the LANCERIVO database to be connected. Gig orders, messaging, and payments are not active in this release yet.</p>
      </div>
    </section>
  );
}
