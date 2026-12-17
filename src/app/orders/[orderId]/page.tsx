import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderDeliveryForm } from "@/components/marketplace/order-delivery-form";
import { updateGigOrderStatusAction } from "@/app/actions/marketplace";
import { ConversationStartForm } from "@/components/marketplace/conversation-start-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Order Details",
  description: "Manage your LANCERIVO order and service delivery.",
};

interface OrderPageProps {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ error?: string }>;
}

interface GigOrderRecord {
  id: string;
  buyer_id: string;
  seller_id: string;
  gig_id: string;
  package_id: string;
  gig_title_snapshot: string;
  package_tier_snapshot: "basic" | "standard" | "premium";
  package_title_snapshot: string;
  package_description_snapshot: string;
  price_snapshot: number;
  currency_snapshot: string;
  delivery_days_snapshot: number;
  revisions_snapshot: number;
  buyer_brief: string;
  status: "requested" | "accepted" | "in_progress" | "delivered" | "revision_requested" | "completed" | "cancelled";
  created_at: string;
}

interface DeliveryRecord {
  id: string;
  revision_number: number;
  message: string;
  created_at: string;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return currency + " " + value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
}

function StatusForm({ orderId, status, label, accent = false }: { orderId: string; status: string; label: string; accent?: boolean }) {
  return (
    <form action={updateGigOrderStatusAction}>
      <input type="hidden" name="orderId" value={orderId}/>
      <input type="hidden" name="status" value={status}/>
      <button className={accent ? "button button-dark" : "button button-outline"} type="submit">{label}</button>
    </form>
  );
}

export default async function OrderDetailPage({ params, searchParams }: OrderPageProps) {
  const { orderId } = await params;
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="marketplace-page section-space"><div className="container"><div className="auth-unavailable"><h1>Order details are not connected yet.</h1><p>Connect the LANCERIVO Supabase project to view private order details.</p><Link className="button button-dark" href="/orders">Back to orders</Link></div></div></section>;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("gig_orders")
    .select("id,buyer_id,seller_id,gig_id,package_id,gig_title_snapshot,package_tier_snapshot,package_title_snapshot,package_description_snapshot,price_snapshot,currency_snapshot,delivery_days_snapshot,revisions_snapshot,buyer_brief,status,created_at")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !data) notFound();
  const order = data as GigOrderRecord;
  const isBuyer = order.buyer_id === userId;
  const isSeller = order.seller_id === userId;
  if (!isBuyer && !isSeller) notFound();

  const { data: deliveryRows } = await supabase
    .from("order_deliveries")
    .select("id,revision_number,message,created_at")
    .eq("order_id", order.id)
    .order("revision_number", { ascending: true });
  const deliveries = (deliveryRows ?? []) as DeliveryRecord[];

  const errorMessages: Record<string, string> = {
    "invalid-transition": "That order action is not available for its current status.",
    "update-failed": "The order status could not be updated. Refresh and try again.",
  };

  return (
    <section className="order-detail-page section-space">
      <div className="container">
        <Link className="text-link job-back-link" href="/orders">← Back to orders</Link>
        {query.error && errorMessages[query.error] ? <p className="form-message form-message-error" role="alert">{errorMessages[query.error]}</p> : null}
        <div className="order-detail-heading">
          <div>
            <p className="section-kicker">ORDER / {order.id.slice(0, 8).toUpperCase()}</p>
            <h1>{order.gig_title_snapshot}</h1>
            <p>{isBuyer ? "You are the buyer" : "You are the seller"} · Requested {new Date(order.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
          </div>
          <div className="order-heading-actions">
            <span className={"gig-status gig-status-" + order.status}>{order.status.replace("_", " ")}</span>
            <ConversationStartForm gigOrderId={order.id} label="Message participant"/>
          </div>
        </div>

        <div className="order-detail-grid">
          <main className="order-detail-main">
            <section className="order-info-panel">
              <p className="section-kicker">ORDERED PACKAGE</p>
              <div className="order-package-heading"><div><span>{order.package_tier_snapshot.toUpperCase()}</span><h2>{order.package_title_snapshot}</h2></div><strong>{formatMoney(Number(order.price_snapshot), order.currency_snapshot)}</strong></div>
              <p>{order.package_description_snapshot}</p>
              <div className="gig-package-facts"><span>{order.delivery_days_snapshot} day delivery</span><span>{order.revisions_snapshot} revisions</span></div>
            </section>
            <section className="order-info-panel">
              <p className="section-kicker">BUYER BRIEF</p>
              <p className="order-brief">{order.buyer_brief}</p>
            </section>
            <section className="order-info-panel">
              <div className="proposal-review-heading"><div><p className="section-kicker">WORK HANDOFF</p><h2>Delivery history</h2></div><span>{deliveries.length} {deliveries.length === 1 ? "delivery" : "deliveries"}</span></div>
              {deliveries.length > 0 ? <div className="order-delivery-list">{deliveries.map((delivery) => (
                <article className="order-delivery-item" key={delivery.id}>
                  <div><strong>Delivery {delivery.revision_number}</strong><span>{new Date(delivery.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span></div>
                  <p>{delivery.message}</p>
                </article>
              ))}</div> : <div className="proposal-empty"><p>The seller has not submitted a delivery yet.</p></div>}
            </section>
          </main>

          <aside className="order-actions-panel">
            <p className="section-kicker">{isSeller ? "SELLER ACTIONS" : "BUYER ACTIONS"}</p>
            {isSeller && order.status === "requested" ? (
              <div className="order-action-stack"><p>Review the brief, then accept the request or decline it.</p><StatusForm orderId={order.id} status="accepted" label="Accept order" accent/><StatusForm orderId={order.id} status="cancelled" label="Cancel request"/></div>
            ) : null}
            {isSeller && order.status === "accepted" ? (
              <div className="order-action-stack"><p>Start working when you are ready to deliver the agreed package.</p><StatusForm orderId={order.id} status="in_progress" label="Start work" accent/><StatusForm orderId={order.id} status="cancelled" label="Cancel order"/></div>
            ) : null}
            {isSeller && (order.status === "in_progress" || order.status === "revision_requested") ? (
              <div className="order-action-stack"><p>Submit a delivery note to send the work to the buyer.</p><OrderDeliveryForm orderId={order.id}/></div>
            ) : null}
            {isBuyer && order.status === "requested" ? (
              <div className="order-action-stack"><p>Your request is waiting for the freelancer to respond.</p><StatusForm orderId={order.id} status="cancelled" label="Cancel request"/></div>
            ) : null}
            {isBuyer && order.status === "delivered" ? (
              <div className="order-action-stack"><p>Review the delivery. Complete the order or request a revision.</p><StatusForm orderId={order.id} status="completed" label="Accept delivery" accent/><StatusForm orderId={order.id} status="revision_requested" label="Request revision"/></div>
            ) : null}
            {order.status === "completed" ? <p className="job-closed-note">This order is complete. The agreed package snapshot and delivery history remain available to both participants.</p> : null}
            {order.status === "cancelled" ? <p className="job-closed-note">This order was cancelled. No payment was collected through LANCERIVO.</p> : null}
            {order.status === "delivered" && isSeller ? <p className="job-closed-note">Your delivery is with the buyer for review.</p> : null}
            <p className="gig-order-disclaimer">Payment processing, escrow, and payouts are not enabled. This page tracks the request and delivery workflow only.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
