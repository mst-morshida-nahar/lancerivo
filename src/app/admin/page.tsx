import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { ModerationReviewForm } from "@/components/marketplace/moderation-review-form";
import { isActiveModerationStatus } from "@/lib/marketplace/moderation-validation.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin Moderation",
  description: "Review member reports and moderation audit history for LANCERIVO.",
};

interface AdminPageProps {
  searchParams: Promise<{ error?: string; updated?: string }>;
}

interface ModerationReportRow {
  id: string;
  reporter_id: string;
  target_type: "job" | "gig" | "profile";
  target_id: string;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  resolution_note: string | null;
  created_at: string;
}

interface AuditRow {
  id: string;
  actor_id: string;
  report_id: string | null;
  target_type: "job" | "gig" | "profile";
  target_id: string;
  action: string;
  before_state: Record<string, unknown>;
  after_state: Record<string, unknown>;
  created_at: string;
}

const errorMessages: Record<string, string> = {
  "admin-access-required": "A trusted admin role is required to open this page.",
  "invalid-report": "That report link is invalid.",
  "invalid-review": "Review decision or resolution note is invalid.",
  "review-failed": "The moderation decision could not be saved. Refresh the report and try again.",
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Admin moderation is not connected yet."/>;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data: adminState, error: adminError } = await supabase.rpc("is_current_admin");
  if (adminError || adminState !== true) redirect("/dashboard?error=admin-access-required");

  const [{ data: reportData, error: reportsError }, { data: auditData, error: auditError }] = await Promise.all([
    supabase
      .from("moderation_reports")
      .select("id,reporter_id,target_type,target_id,reason,details,status,resolution_note,created_at")
      .in("status", ["open", "reviewing"])
      .order("created_at", { ascending: true })
      .limit(100),
    supabase
      .from("moderation_audit")
      .select("id,actor_id,report_id,target_type,target_id,action,before_state,after_state,created_at")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const reports = (reportData ?? []) as ModerationReportRow[];
  const audit = (auditData ?? []) as AuditRow[];
  const reporterIds = [...new Set(reports.map((report) => report.reporter_id))];
  let reporterNames: Record<string, string> = {};
  if (reporterIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id,display_name")
      .in("id", reporterIds);
    reporterNames = Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile.display_name]));
  }

  return (
    <section className="moderation-page section-space">
      <div className="container">
        <div className="moderation-heading">
          <div>
            <p className="section-kicker">TRUST & SAFETY / ADMIN</p>
            <h1>Review reports.<br/><span>Protect the marketplace.</span></h1>
            <p>Only database-provisioned administrators can access this workspace. Member profile data cannot grant moderation access.</p>
          </div>
          <Link className="button button-outline" href="/dashboard">Back to workspace</Link>
        </div>

        {query.error && errorMessages[query.error] ? <p className="form-message form-message-error" role="alert">{errorMessages[query.error]}</p> : null}
        {query.updated === "report" ? <p className="form-message form-message-success" role="status">Moderation decision saved and audit event recorded.</p> : null}

        <div className="moderation-summary">
          <article><span>OPEN QUEUE</span><strong>{reports.filter((report) => report.status === "open").length}</strong></article>
          <article><span>UNDER REVIEW</span><strong>{reports.filter((report) => report.status === "reviewing").length}</strong></article>
          <article><span>AUDIT EVENTS</span><strong>{audit.length}</strong></article>
        </div>

        <div className="moderation-section-heading">
          <div><p className="section-kicker">REVIEW QUEUE</p><h2>Member reports</h2></div>
          <span>{reports.length} active reports · maximum 100 shown</span>
        </div>
        {reportsError ? <p className="form-message form-message-error">The report queue could not be loaded.</p> : null}
        {reports.length > 0 ? (
          <div className="moderation-report-list">
            {reports.filter((report): report is ModerationReportRow & { status: "open" | "reviewing" } => isActiveModerationStatus(report.status)).map((report) => (
              <article className="moderation-report-card" key={report.id}>
                <div className="moderation-report-card-header">
                  <div>
                    <span className={"moderation-status moderation-status-" + report.status}>{report.status}</span>
                    <p className="section-kicker">{report.target_type.toUpperCase()} / {report.reason.toUpperCase()}</p>
                    <h3>Report {report.id.slice(0, 8)}</h3>
                  </div>
                  <span className="moderation-date">{new Date(report.created_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                </div>
                <p className="moderation-report-details">{report.details}</p>
                <dl className="moderation-report-meta">
                  <div><dt>Reported by</dt><dd>{reporterNames[report.reporter_id] ?? "LANCERIVO member"}</dd></div>
                  <div><dt>Target ID</dt><dd><code>{report.target_id}</code></dd></div>
                  <div><dt>Target type</dt><dd>{report.target_type}</dd></div>
                </dl>
                <ModerationReviewForm reportId={report.id} status={report.status}/>
              </article>
            ))}
          </div>
        ) : (
          <div className="moderation-empty"><h3>No active reports.</h3><p>New member reports will appear here for review.</p></div>
        )}

        <div className="moderation-section-heading moderation-audit-heading">
          <div><p className="section-kicker">IMMUTABLE HISTORY</p><h2>Moderation audit trail</h2></div>
          <span>Latest {audit.length} events</span>
        </div>
        {auditError ? <p className="form-message form-message-error">The audit trail could not be loaded.</p> : null}
        {audit.length > 0 ? (
          <div className="moderation-audit-list">
            {audit.map((event) => (
              <article className="moderation-audit-item" key={event.id}>
                <div><strong>{event.action.replaceAll("_", " ")}</strong><span>{event.target_type} · <code>{event.target_id.slice(0, 8)}</code></span></div>
                <time>{new Date(event.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>
              </article>
            ))}
          </div>
        ) : <p className="moderation-audit-empty">No moderation decisions have been recorded yet.</p>}
      </div>
    </section>
  );
}
