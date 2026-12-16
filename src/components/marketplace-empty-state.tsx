import Link from "next/link";

interface MarketplaceEmptyStateProps {
  heading: string;
  description: string;
  query?: string;
  alternateHref: string;
  alternateLabel: string;
}

export function MarketplaceEmptyState({
  heading,
  description,
  query,
  alternateHref,
  alternateLabel,
}: MarketplaceEmptyStateProps) {
  return (
    <section className="empty-state" aria-live="polite">
      <div className="empty-state-mark" aria-hidden="true">✳</div>
      <h2>{heading}</h2>
      {query ? <p className="query-context">Your search: <strong>{query}</strong></p> : null}
      <p>{description}</p>
      <Link className="text-link" href={alternateHref}>
        {alternateLabel} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
