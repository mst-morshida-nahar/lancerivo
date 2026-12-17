import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Track your LANCERIVO service orders and deliveries.",
};

interface GigOrderListItem {
  id: string;
  buyer_id: string;
  seller_id: string;
  gig_title_snapshot: string;
  package_tier_snapshot: "basic" | "standard" | "premium";
  package_title_snapshot: string;
  price_snapshot: number;
  currency_snapshot: string;
  status: string;
  created_at: string;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return currency + " " + value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
}

export default async function OrdersPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Your order workspace is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("gig_orders")
    .select("id,buyer_id,seller_id,gig_title_snapshot,package_tier_snapshot,package_title_snapshot,price_snapshot,currency_snapshot,status,created_at")
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as GigOrderListItem[];

  return (
    <section className="dashboard-page section-space">
      <div className="container">
        <div className="dashboard-heading">
          <div>
            <p className="section-kicker">ORDER WORKSPACE</p>
            <h1>Your orders<br /><span>and deliveries.</span></h1>
            <p>Track service requests, seller progress, revisions, and completed handoffs.</p>
          </div>
          <Link className="button button-outline" href="/gigs">Explore services</Link>
        </div>
        {error ? <p className="form-message form-message-error">Your orders could not be loaded. Refresh and try again.</p> : null}
        {orders.length > 0 ? (
          <div className="manage-gig-list">
            {orders.map((order) => (
              <article className="order-list-card" key={order.id}>
                <div className="manage-gig-main">
                  <span className={"gig-status gig-status-" + order.status}>{order.status.replace("_", " ")}</span>
                  <h2><Link href={"/orders/" + order.id}>{order.gig_title_snapshot}</Link></h2>
                  <p>{order.package_tier_snapshot.toUpperCase()} · {order.package_title_snapshot}</p>
                  <span className="field-hint">{order.buyer_id === userId ? "You are the buyer" : "You are the seller"} · {new Date(order.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
                <div className="order-list-side">
                  <strong>{formatMoney(Number(order.price_snapshot), order.currency_snapshot)}</strong>
                  <Link className="button button-dark button-small" href={"/orders/" + order.id}>View order ↗</Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="auth-unavailable">
            <h2>No service orders yet.</h2>
            <p>When you request a package or receive an order as a seller, it will appear here.</p>
            <Link className="button button-dark" href="/gigs">Explore services ↗</Link>
          </div>
        )}
        <p className="dashboard-note">Orders in this release are request and delivery records only. Payments, escrow, and payouts are not enabled.</p>
      </div>
    </section>
  );
}
