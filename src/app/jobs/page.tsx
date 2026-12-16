import type { Metadata } from "next";
import { MarketplaceEmptyState } from "@/components/marketplace-empty-state";
import { MarketplaceSearch } from "@/components/marketplace-search";
import { normalizeSearchQuery } from "@/lib/marketplace-search.mjs";

export const metadata: Metadata = {
  title: "Find Work",
  description: "Search project opportunities on LANCERIVO.",
};

interface JobsPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const params = await searchParams;
  const queryValue = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = normalizeSearchQuery(queryValue);

  return (
    <section className="marketplace-page section-space">
      <div className="container">
        <div className="marketplace-page-heading">
          <p className="section-kicker">PROJECT MARKETPLACE</p>
          <h1>Find work that<br /><span>moves you forward.</span></h1>
          <p>Explore opportunities from people looking for your skills and perspective.</p>
        </div>
        <MarketplaceSearch initialSurface="jobs" initialQuery={query} />
        <MarketplaceEmptyState
          heading="The opportunity board is being prepared."
          description="No live job posts are available yet. We will show verified marketplace listings here as soon as the first projects are published."
          query={query}
          alternateHref="/gigs"
          alternateLabel="Explore fixed-price services instead"
        />
      </div>
    </section>
  );
}
