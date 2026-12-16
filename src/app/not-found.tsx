import Link from "next/link";

export default function NotFound() {
  return (
    <section className="not-found-section">
      <div className="container not-found-inner">
        <p className="section-kicker">404 / PAGE NOT FOUND</p>
        <h1>This page took<br /><span>a different route.</span></h1>
        <p>The page may have moved, or the address may be incorrect.</p>
        <Link className="button button-dark" href="/">Back to LANCERIVO <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}
