import type { Metadata } from "next";
import Link from "next/link";
import { MarketplaceEmptyState } from "@/components/marketplace-empty-state";
import { MarketplaceSearch } from "@/components/marketplace-search";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeSearchQuery } from "@/lib/marketplace-search.mjs";

export const metadata: Metadata = {
  title: "Find Work",
  description: "Search project opportunities on LANCERIVO.",
};

interface JobsPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

interface PublicJob {
  id: string;
  title: string;
  category: string;
  budget_type: "fixed" | "hourly";
  budget_min: number;
  budget_max: number;
  currency: string;
  workplace: "remote" | "onsite" | "hybrid";
  published_at: string;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return currency + " " + value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const params = await searchParams;
  const queryValue = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = normalizeSearchQuery(queryValue);
  const supabase = await createSupabaseServerClient();

  let jobs: PublicJob[] = [];
  let feedError = false;

  if (supabase) {
    let request = supabase
      .from("jobs")
      .select("id,title,category,budget_type,budget_min,budget_max,currency,workplace,published_at")
      .eq("status", "open")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .range(0, 19);

    const safeQuery = query.replace(/[%_]/g, " ").trim();
    if (safeQuery.length >= 2) request = request.ilike("title", "%" + safeQuery + "%");

    const result = await request;
    feedError = Boolean(result.error);
    jobs = (result.data ?? []) as PublicJob[];
  }

  return (
    <section className="marketplace-page section-space">
      <div className="container">
        <div className="marketplace-page-heading">
          <p className="section-kicker">PROJECT MARKETPLACE</p>
          <h1>Find work that<br /><span>moves you forward.</span></h1>
          <p>Explore opportunities from people looking for your skills and perspective.</p>
        </div>
        <MarketplaceSearch initialSurface="jobs" initialQuery={query} />
        <div className="jobs-toolbar">
          <span>{feedError ? "Job feed unavailable" : jobs.length + (jobs.length === 1 ? " opportunity" : " opportunities")}</span>
          <Link className="text-link" href="/jobs/new">Post a project <span aria-hidden="true">↗</span></Link>
        </div>

        {jobs.length > 0 ? (
          <div className="jobs-list">
            {jobs.map((job) => (
              <article className="job-listing" key={job.id}>
                <div className="job-listing-main">
                  <div className="job-listing-meta">
                    <span>{job.category}</span>
                    <span>{job.workplace === "onsite" ? "On-site" : job.workplace === "hybrid" ? "Hybrid" : "Remote"}</span>
                  </div>
                  <h2><Link href={"/jobs/" + job.id}>{job.title}</Link></h2>
                  <p>Published {new Date(job.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                </div>
                <div className="job-listing-side">
                  <strong>{formatMoney(Number(job.budget_min), job.currency)} – {formatMoney(Number(job.budget_max), job.currency)}</strong>
                  <span>{job.budget_type === "hourly" ? "Hourly budget" : "Fixed-price budget"}</span>
                  <Link className="text-link" href={"/jobs/" + job.id}>View details <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <MarketplaceEmptyState
            heading={feedError ? "The job board could not be loaded." : !supabase ? "The opportunity board is being prepared." : "No matching opportunities yet."}
            description={feedError
              ? "The marketplace database is not ready for job discovery. Apply the jobs migration and reconnect the LANCERIVO Supabase project."
              : !supabase
                ? "The job feed will show verified client projects after the LANCERIVO database is connected."
                : query
                  ? "No open job posts match this title search. Try another term or check back as clients publish projects."
                  : "No live job posts are available yet. We will show verified marketplace listings as soon as the first projects are published."}
            query={query}
            alternateHref="/gigs"
            alternateLabel="Explore fixed-price services instead"
          />
        )}
      </div>
    </section>
  );
}
