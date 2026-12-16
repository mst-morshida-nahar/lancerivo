import type { Metadata } from "next";
import Link from "next/link";
import { MarketplaceEmptyState } from "@/components/marketplace-empty-state";
import { MarketplaceSearch } from "@/components/marketplace-search";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeSearchQuery } from "@/lib/marketplace-search.mjs";

export const metadata: Metadata = {
  title: "Explore Services",
  description: "Discover fixed-price freelance services and packages on LANCERIVO.",
};

interface GigsPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

interface PublicGig {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  published_at: string | null;
}

interface PublicPackage {
  id: string;
  gig_id: string;
  tier: "basic" | "standard" | "premium";
  price: number;
  currency: string;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return currency + " " + value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
}

export default async function GigsPage({ searchParams }: GigsPageProps) {
  const params = await searchParams;
  const queryValue = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = normalizeSearchQuery(queryValue);
  const supabase = await createSupabaseServerClient();

  let gigs: PublicGig[] = [];
  let packages: PublicPackage[] = [];
  let catalogueError = false;

  if (supabase) {
    let request = supabase
      .from("gigs")
      .select("id,title,description,category,tags,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .range(0, 19);

    const safeQuery = query.replace(/[%_]/g, " ").trim();
    if (safeQuery.length >= 2) request = request.ilike("title", "%" + safeQuery + "%");

    const result = await request;
    catalogueError = Boolean(result.error);
    gigs = (result.data ?? []) as PublicGig[];

    const gigIds = gigs.map((gig) => gig.id);
    if (!result.error && gigIds.length > 0) {
      const packageResult = await supabase
        .from("gig_packages")
        .select("id,gig_id,tier,price,currency")
        .in("gig_id", gigIds)
        .eq("is_active", true)
        .order("price", { ascending: true });
      catalogueError = Boolean(packageResult.error);
      packages = (packageResult.data ?? []) as PublicPackage[];
    }
  }

  const packageMap = new Map<string, PublicPackage[]>();
  for (const item of packages) {
    const entries = packageMap.get(item.gig_id) ?? [];
    entries.push(item);
    packageMap.set(item.gig_id, entries);
  }

  return (
    <section className="marketplace-page section-space">
      <div className="container">
        <div className="marketplace-page-heading">
          <p className="section-kicker">FIXED-PRICE SERVICES</p>
          <h1>Find the right skill<br /><span>for the task ahead.</span></h1>
          <p>Choose a clear package, review the scope, and request a service from an independent freelancer.</p>
        </div>
        <MarketplaceSearch initialSurface="gigs" initialQuery={query} />
        <div className="jobs-toolbar">
          <span>{catalogueError ? "Service catalogue unavailable" : gigs.length + (gigs.length === 1 ? " service" : " services")}</span>
          <Link className="text-link" href="/gigs/new">Publish a service <span aria-hidden="true">↗</span></Link>
        </div>

        {gigs.length > 0 ? (
          <div className="gig-listing-grid">
            {gigs.map((gig) => {
              const items = packageMap.get(gig.id) ?? [];
              const cheapest = items[0];
              return (
                <article className="gig-listing-card" key={gig.id}>
                  <div className="gig-listing-card-top">
                    <span className="gig-category">{gig.category}</span>
                    <span className="gig-package-count">{items.length} {items.length === 1 ? "package" : "packages"}</span>
                  </div>
                  <h2><Link href={"/gigs/" + gig.id}>{gig.title}</Link></h2>
                  <p>{gig.description}</p>
                  {gig.tags.length > 0 ? <div className="gig-tags">{gig.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}</div> : null}
                  <div className="gig-listing-card-bottom">
                    <div><span>STARTING AT</span><strong>{cheapest ? formatMoney(Number(cheapest.price), cheapest.currency) : "Package unavailable"}</strong></div>
                    <Link className="button button-dark button-small" href={"/gigs/" + gig.id}>View service <span aria-hidden="true">↗</span></Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <MarketplaceEmptyState
            heading={catalogueError ? "The service catalogue could not be loaded." : !supabase ? "The service catalogue is being prepared." : "No matching services yet."}
            description={catalogueError
              ? "The marketplace database is not ready for service discovery. Apply the Gigs and Orders migration and reconnect the LANCERIVO Supabase project."
              : !supabase
                ? "Real freelancer offers will appear here after the LANCERIVO database is connected."
                : query
                  ? "No published services match this title search. Try another term or check back as freelancers publish packages."
                  : "No live freelancer services are published yet. We will display real packages as soon as sellers publish them."}
            query={query}
            alternateHref="/jobs"
            alternateLabel="Browse project opportunities instead"
          />
        )}
      </div>
    </section>
  );
}
