import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { markNotificationReadAction } from "@/app/actions/messaging";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Your LANCERIVO proposal, order, and message updates.",
};

interface NotificationRow {
  id: string;
  event_type: string;
  title: string;
  body: string;
  href: string;
  read_at: string | null;
  created_at: string;
}

export default async function NotificationsPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Your notifications are almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("notifications")
    .select("id,event_type,title,body,href,read_at,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  const notifications = (data ?? []) as NotificationRow[];
  const unreadCount = notifications.filter((item) => !item.read_at).length;

  return (
    <section className="notifications-page section-space">
      <div className="container">
        <div className="inbox-heading">
          <div>
            <p className="section-kicker">YOUR UPDATES</p>
            <h1>Stay in the loop<br /><span>without losing focus.</span></h1>
            <p>Proposal, order, and private message activity from your LANCERIVO workspace.</p>
          </div>
          <Link className="button button-outline" href="/messages">Open messages</Link>
        </div>
        <div className="notifications-toolbar">
          <span>{unreadCount} unread</span>
          <span>Latest 50 notifications</span>
        </div>
        {error ? <p className="form-message form-message-error">Notifications could not be loaded. Refresh and try again.</p> : null}
        {notifications.length > 0 ? (
          <div className="notification-list">
            {notifications.map((notification) => (
              <article className={notification.read_at ? "notification-item notification-item-read" : "notification-item"} key={notification.id}>
                <span className={"notification-kind notification-kind-" + notification.event_type} aria-hidden="true"></span>
                <div className="notification-content">
                  <div className="notification-content-top">
                    <strong>{notification.title}</strong>
                    <span>{new Date(notification.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                  </div>
                  <p>{notification.body}</p>
                  <div className="notification-actions">
                    <Link className="text-link" href={notification.href}>Open update <span aria-hidden="true">→</span></Link>
                    {!notification.read_at ? (
                      <form action={markNotificationReadAction}>
                        <input type="hidden" name="notificationId" value={notification.id}/>
                        <button className="notification-read-button" type="submit">Mark as read</button>
                      </form>
                    ) : <span className="field-hint">Read</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="auth-unavailable">
            <h2>You're all caught up.</h2>
            <p>New proposal, order, and message updates will appear here.</p>
          </div>
        )}
      </div>
    </section>
  );
}
