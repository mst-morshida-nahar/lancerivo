import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand-block">
          <BrandMark />
          <p>Make your next move count.</p>
        </div>
        <div className="footer-links">
          <div>
            <h2>Explore</h2>
            <Link href="/jobs">Find work</Link>
            <Link href="/gigs">Explore services</Link>
          </div>
          <div>
            <h2>About</h2>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#ways-to-work">For independent talent</Link>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} LANCERIVO</span>
        <span>Built for work without borders.</span>
      </div>
    </footer>
  );
}
