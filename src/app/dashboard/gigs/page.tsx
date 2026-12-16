import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { setGigStatusAction } from "@/app/actions/marketplace";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "My Services",
  description: "Manage your LANCERIVO service listings.",
};

interface ManagedGig {
  id: string;
  title: string;
  category: string;
  status: "draft" | "published" | "paused";
  created_at: string;
}

export default async function ManageGigsPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Your service dashboard is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data: profile } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
  if (profile?.account_type !== "freelancer" && profile?.account_type !== "both") redirect("/dashboard");

  const { data, error } = await supabase
    .from("gigs")
    .select("id,title,category,status,created_at")
    .eq("freelancer_id", userId)
    .order("created_at", { ascending: false });
  const gigs = (data ?? []) as ManagedGig[];

  return (
    <section className="dashboard-page section-space">
      <div className="container">
        <div className="dashboard-heading">
          <div>
            <p className="section-kicker">FREELANCER WORKSPACE</p>
            <h1>My services<br /><span>and packages.</span></h1>
            <p>Update your fixed-price offers and control which services are visible to clients.</p>
          </div>
          <Link className="button button-dark" href="/gigs/new">Publish a service ↗</Link>
        </div>
        {error ? <p className="form-message form-message-error">Your service list could not be loaded. Refresh and try again.</p> : null}
        {gigs.length > 0 ? (
          <div className="manage-gig-list">
            {gigs.map((gig) => (
              <article className="manage-gig-card" key={gig.id}>
                <div className="manage-gig-main">
                  <span className={"gig-status gig-status-" + gig.status}>{gig.status}</span>
                  <h2><Link href={"/gigs/" + gig.id}>{gig.title}</Link></h2>
                  <p>{gig.category}</p>
                </div>
                <div className="manage-gig-actions">
                  <Link className="button button-outline" href={"/gigs/" + gig.id + "/edit"}>Edit service</Link>
                  {gig.status === "published" ? (
                    <form action={setGigStatusAction}><input type="hidden" name="gigId" value={gig.id}/><input type="hidden" name="status" value="paused"/><button className="button button-outline" type="submit">Pause</button></form>
                  ) : gig.status === "paused" ? (
                    <form action={setGigStatusAction}><input type="hidden" name="gigId" value={gig.id}/><input type="hidden" name="status" value="published"/><button className="button button-dark" type="submit">Publish</button></form>
                  ) : <span className="field-hint">Complete Basic package to publish this draft.</span>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="auth-unavailable">
            <h2>You haven't published a service yet.</h2>
            <p>Create your first package with a defined scope, fixed price, and delivery estimate.</p>
            <Link className="button button-dark" href="/gigs/new">Create your first service ↗</Link>
          </div>
        )}
      </div>
    </section>
  );
}
