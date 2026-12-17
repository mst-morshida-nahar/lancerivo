import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { signOutAction } from "@/app/actions/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = supabase ? await supabase.auth.getClaims() : { data: null };
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  const isAuthenticated = userId !== null;

  let unreadCount = 0;
  let isAdmin = false;
  if (supabase && userId) {
    const { data: adminState } = await supabase.rpc("is_current_admin");
    isAdmin = adminState === true;
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null);
    unreadCount = count ?? 0;
  }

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
          {isAuthenticated ? (
            <>
              <Link className="header-text-link header-utility-link" href="/messages">Messages</Link>
              <Link className="header-text-link header-utility-link" href="/notifications">
                Alerts{unreadCount > 0 ? <span className="header-unread-count">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}
              </Link>
              {isAdmin ? <Link className="header-text-link header-utility-link" href="/admin">Admin</Link> : null}
              <Link className="button button-dark button-small" href="/dashboard">Dashboard</Link>
              <form action={signOutAction} className="header-signout">
                <button type="submit">Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link className="header-text-link" href="/sign-in">Sign in</Link>
              <Link className="button button-dark button-small" href="/sign-up">
                Get started <span aria-hidden="true">↗</span>
              </Link>
            </>
          )}
        </div>
        <details className="mobile-nav">
          <summary aria-label="Open navigation"><span></span><span></span></summary>
          <nav aria-label="Mobile navigation">
            <Link href="/jobs">Find work</Link>
            <Link href="/gigs">Explore services</Link>
            <Link href="/#how-it-works">How it works</Link>
            {isAuthenticated ? (
              <>
                <Link href="/messages">Messages</Link>
                <Link href="/notifications">Alerts {unreadCount > 0 ? "(" + unreadCount + ")" : ""}</Link>
                {isAdmin ? <Link href="/admin">Admin moderation</Link> : null}
                <Link href="/dashboard">Dashboard</Link>
                <form action={signOutAction}><button className="mobile-signout" type="submit">Sign out</button></form>
              </>
            ) : (
              <>
                <Link href="/sign-in">Sign in</Link>
                <Link href="/sign-up">Create account</Link>
              </>
            )}
          </nav>
        </details>
      </div>
    </header>
  );
}
