import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <BrandMark />
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/jobs">Find work</Link>
          <Link href="/gigs">Explore services</Link>
          <Link href="/#how-it-works">How it works</Link>
        </nav>
        <div className="header-actions">
          <Link className="header-text-link" href="/jobs">Browse marketplace</Link>
          <Link className="button button-dark button-small" href="/#ways-to-work">
            Get started <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <details className="mobile-nav">
          <summary aria-label="Open navigation"><span></span><span></span></summary>
          <nav aria-label="Mobile navigation">
            <Link href="/jobs">Find work</Link>
            <Link href="/gigs">Explore services</Link>
            <Link href="/#how-it-works">How it works</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
