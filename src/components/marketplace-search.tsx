"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { buildMarketplaceSearchUrl } from "@/lib/marketplace-search.mjs";

type MarketplaceSurface = "jobs" | "gigs";

interface MarketplaceSearchProps {
  initialSurface?: MarketplaceSurface;
  initialQuery?: string;
}

export function MarketplaceSearch({
  initialSurface = "jobs",
  initialQuery = "",
}: MarketplaceSearchProps) {
  const router = useRouter();
  const [surface, setSurface] = useState<MarketplaceSurface>(initialSurface);
  const [query, setQuery] = useState(initialQuery);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(buildMarketplaceSearchUrl(surface, query));
  }

  return (
    <form className="marketplace-search" onSubmit={handleSubmit} role="search">
      <div className="search-modes" aria-label="Choose what to search">
        <button className={surface === "jobs" ? "search-mode is-active" : "search-mode"} type="button" aria-pressed={surface === "jobs"} onClick={() => setSurface("jobs")}>
          Find jobs
        </button>
        <button className={surface === "gigs" ? "search-mode is-active" : "search-mode"} type="button" aria-pressed={surface === "gigs"} onClick={() => setSurface("gigs")}>
          Find services
        </button>
      </div>
      <div className="search-input-row">
        <label className="search-field">
          <span className="search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
              <path d="m16 16 4.3 4.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          <span className="sr-only">Search jobs or services</span>
          <input
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={surface === "jobs" ? "Try ‘product designer’ or ‘React developer’" : "Try ‘brand identity’ or ‘video editing’"}
            autoComplete="off"
          />
        </label>
        <button className="button button-accent search-submit" type="submit">
          Search <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
