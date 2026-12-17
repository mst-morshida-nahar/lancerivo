import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GigOrderForm } from "@/components/marketplace/gig-order-form";
import { setGigStatusAction } from "@/app/actions/marketplace";
import { ReportForm } from "@/components/marketplace/report-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Service Details",
  description: "Review service packages and request work from a LANCERIVO freelancer.",
};

interface GigPageProps {
  params: Promise<{ gigId: string }>;
}

interface GigRecord {
  id: string;
  freelancer_id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  status: "draft" | "published" | "paused";
  published_at: string | null;
}

interface PackageRecord {
  id: string;
  tier: "basic" | "standard" | "premium";
  title: string;
  description: string;
  price: number;
  currency: string;
  delivery_days: number;
  revisions: number;
  is_active: boolean;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return currency + " " + value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
}

export default async function GigDetailPage({ params }: GigPageProps) {
  const { gigId } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <section className="marketplace-page section-space"><div className="container"><div className="auth-unavailable"><h1>Service details are not connected yet.</h1><p>Connect the LANCERIVO Supabase project to load live packages.</p><Link className="button button-dark" href="/gigs">Back to services</Link></div></div></section>;
  }

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  const { data: gigData, error } = await supabase
    .from("gigs")
    .select("id,freelancer_id,title,description,category,tags,status,published_at")
    .eq("id", gigId)
    .maybeSingle();

  if (error || !gigData) notFound();
  const gig = gigData as GigRecord;
  const isOwner = userId === gig.freelancer_id;

  let accountType: string | null = null;
  if (userId) {
    const { data: profile } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
    accountType = profile?.account_type ?? null;
  }

  const { data: packageData } = await supabase
    .from("gig_packages")
    .select("id,tier,title,description,price,currency,delivery_days,revisions,is_active")
    .eq("gig_id", gig.id)
    .order("price", { ascending: true });
  const packages = (packageData ?? []) as PackageRecord[];

  const errorMessage = gig.status === "published" ? null : gig.status === "paused"
    ? "This service is temporarily paused by its owner."
    : "This service is still a draft and is not available for orders.";

  return (
    <section className="gig-detail-page section-space">
      <div className="container">
        <Link className="text-link job-back-link" href="/gigs">← Back to services</Link>
        <div className="gig-detail-layout">
          <article className="gig-detail-main">
            <div className="job-listing-meta"><span>{gig.category}</span><span>{gig.status.replace("_", " ")}</span></div>
            <h1>{gig.title}</h1>
            {gig.published_at ? <p className="job-published">Published {new Date(gig.published_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p> : null}
            {gig.tags.length > 0 ? <div className="gig-tags gig-detail-tags">{gig.tags.map((tag) => <span key={tag}>{tag}</span>)}</div> : null}
            <div className="job-detail-copy"><h2>About this service</h2><p>{gig.description}</p></div>
            {!isOwner ? (
              <section className="moderation-report-targets">
                <ReportForm targetType="gig" targetId={gig.id} label="Report this service"/>
                <ReportForm targetType="profile" targetId={gig.freelancer_id} label="Report the freelancer profile"/>
              </section>
            ) : null}
            {isOwner ? (
              <section className="gig-owner-panel">
                <div><p className="section-kicker">SELLER CONTROLS</p><h2>Manage your service</h2><p>Edit the service details and package pricing, or pause it while you are unavailable.</p></div>
                <div className="gig-owner-actions">
                  <Link className="button button-dark" href={"/gigs/" + gig.id + "/edit"}>Edit service ↗</Link>
                  {gig.status === "published" ? (
                    <form action={setGigStatusAction}><input type="hidden" name="gigId" value={gig.id}/><input type="hidden" name="status" value="paused"/><button className="button button-outline" type="submit">Pause service</button></form>
                  ) : gig.status === "paused" ? (
                    <form action={setGigStatusAction}><input type="hidden" name="gigId" value={gig.id}/><input type="hidden" name="status" value="published"/><button className="button button-outline" type="submit">Publish again</button></form>
                  ) : null}
                </div>
              </section>
            ) : null}
          </article>

          <aside className="gig-package-sidebar">
            <p className="section-kicker">CHOOSE A PACKAGE</p>
            {errorMessage ? <p className="job-sidebar-note">{errorMessage}</p> : null}
            <div className="gig-package-stack">
              {packages.filter((item) => item.is_active || isOwner).map((item) => (
                <article className={"gig-package-card gig-package-card-" + item.tier} key={item.id}>
                  <div className="gig-package-card-top"><span>{item.tier}</span>{item.tier === "standard" ? <span className="gig-package-popular">MORE SCOPE</span> : null}</div>
                  <h2>{item.title}</h2>
                  <strong>{formatMoney(Number(item.price), item.currency)}</strong>
                  <p>{item.description}</p>
                  <div className="gig-package-facts"><span>{item.delivery_days} day delivery</span><span>{item.revisions} revisions</span></div>
                  {gig.status === "published" && !isOwner && item.is_active ? (
                    accountType === "client" || accountType === "both" ? <GigOrderForm packageId={item.id}/> : userId ? <p className="job-sidebar-note">A Client or Both account is required to order this service. <Link href="/profile">Review your account</Link>.</p> : <Link className="button button-dark" href="/sign-in">Sign in to order ↗</Link>
                  ) : isOwner ? <p className="field-hint">This is your package. Buyers cannot order from your own listing.</p> : null}
                </article>
              ))}
              {packages.length === 0 ? <div className="proposal-empty"><p>No package has been added yet.</p></div> : null}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
