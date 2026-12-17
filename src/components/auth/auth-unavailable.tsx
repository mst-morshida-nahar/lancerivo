import Link from "next/link";

export function AuthUnavailable({ heading = "Account services are not connected yet." }: { heading?: string }) {
  return (
    <section className="auth-unavailable">
      <span className="auth-unavailable-mark" aria-hidden="true">↗</span>
      <h1>{heading}</h1>
      <p>LANCERIVO's account screens are ready, but a dedicated Supabase project still needs to be connected before registration and profile data can go live.</p>
      <Link className="button button-dark" href="/">Back to marketplace</Link>
    </section>
  );
}
