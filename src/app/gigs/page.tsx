import type { Metadata } from "next";
import { MarketplaceEmptyState } from "@/components/marketplace-empty-state";
import { MarketplaceSearch } from "@/components/marketplace-search";
import { normalizeSearchQuery } from "@/lib/marketplace-search.mjs";

export const metadata: Metadata = {
  title: "Explore Services",
  description: "Discover fixed-price freelance services on LANCERIVO.",
};

interface GigsPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function GigsPage({ searchParams }: GigsPageProps) {
  const params = await searchParams;
  const queryValue = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = normalizeSearchQuery(queryValue);

  return (
    <section className="marketplace-page section-space">
      <div className="container">
        <div className="marketplace-page-heading">
          <p className="section-kicker">FIXED-PRICE SERVICES</p>
          <h1>Find the right skill<br /><span>for the task ahead.</span></h1>
          <p>Browse services with clear packages, defined deliverables, and a focused scope of work.</p>
        </div>
        <MarketplaceSearch initialSurface="gigs" initialQuery={query} />
        <MarketplaceEmptyState
          heading="The service catalogue is getting ready."
          description="No live services are published yet. This page will display real freelancer offers when the marketplace catalogue opens."
          query={query}
          alternateHref="/jobs"
          alternateLabel="Browse project opportunities instead"
        />
      </div>
    </section>
  );
}
