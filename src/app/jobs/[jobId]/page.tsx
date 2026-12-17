import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProposalForm } from "@/components/marketplace/proposal-form";
import { reviewProposalAction, setJobStatusAction } from "@/app/actions/marketplace";
import { ConversationStartForm } from "@/components/marketplace/conversation-start-form";
import { ReportForm } from "@/components/marketplace/report-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Project Details", description: "Review project requirements and submit a proposal." };

interface JobDetailPageProps { params: Promise<{ jobId: string }>; searchParams: Promise<{ error?: string; updated?: string }>; }
interface JobRecord { id: string; client_id: string; title: string; description: string; category: string; budget_type: "fixed" | "hourly"; budget_min: number; budget_max: number; currency: string; workplace: "remote" | "onsite" | "hybrid"; status: "open" | "closed"; published_at: string; }
interface ProposalRecord { id: string; freelancer_id: string; cover_letter: string; proposed_budget: number; estimated_days: number; status: "submitted" | "shortlisted" | "accepted" | "rejected" | "withdrawn"; created_at: string; }
function formatMoney(value: number, currency: string) { try { return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value); } catch { return currency + " " + value.toLocaleString("en-US", { maximumFractionDigits: 0 }); } }

export default async function JobDetailPage({ params, searchParams }: JobDetailPageProps) {
  const { jobId } = await params;
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="marketplace-page section-space"><div className="container"><div className="auth-unavailable"><h1>Job details are not connected yet.</h1><p>Connect the LANCERIVO Supabase project to load live project details.</p><Link className="button button-dark" href="/jobs">Back to jobs</Link></div></div></section>;

  const { data: jobData, error: jobError } = await supabase.from("jobs").select("id,client_id,title,description,category,budget_type,budget_min,budget_max,currency,workplace,status,published_at").eq("id", jobId).maybeSingle();
  if (jobError || !jobData) notFound();
  const job = jobData as JobRecord;
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  const isOwner = userId === job.client_id;
  let accountType: string | null = null;
  if (userId) { const { data: profile } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle(); accountType = profile?.account_type ?? null; }

  let proposals: ProposalRecord[] = [];
  let applicantProfiles: Record<string, { display_name: string; handle: string | null; headline: string | null }> = {};
  let myProposal: ProposalRecord | null = null;
  if (userId && !isOwner && (accountType === "freelancer" || accountType === "both")) {
    const { data: ownProposal } = await supabase
      .from("proposals")
      .select("id,freelancer_id,cover_letter,proposed_budget,estimated_days,status,created_at")
      .eq("job_id", job.id)
      .eq("freelancer_id", userId)
      .maybeSingle();
    myProposal = (ownProposal ?? null) as ProposalRecord | null;
  }
  if (isOwner) {
    const { data } = await supabase.from("proposals").select("id,freelancer_id,cover_letter,proposed_budget,estimated_days,status,created_at").eq("job_id", job.id).order("created_at", { ascending: true });
    proposals = (data ?? []) as ProposalRecord[];
    const freelancerIds = [...new Set(proposals.map((proposal) => proposal.freelancer_id))];
    if (freelancerIds.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("id,display_name,handle,headline").in("id", freelancerIds);
      for (const profile of profiles ?? []) applicantProfiles[profile.id] = profile;
    }
  }

  const errorMessages: Record<string, string> = {
    "another-proposal-accepted": "Another proposal has already been accepted for this job.",
    "proposal-update-failed": "That proposal could not be updated. Check the current job status and try again.",
    "job-status-failed": "The job status could not be changed. Refresh and try again.",
  };

  return (
    <section className="job-detail-page section-space"><div className="container">
      <Link className="text-link job-back-link" href="/jobs">← Back to jobs</Link>
      {query.error && errorMessages[query.error] ? <p className="form-message form-message-error" role="alert">{errorMessages[query.error]}</p> : null}
      {query.updated === "proposal" ? <p className="form-message form-message-success" role="status">Proposal status updated.</p> : null}
      <div className="job-detail-grid">
        <article className="job-detail-main">
          <div className="job-listing-meta"><span>{job.category}</span><span>{job.status === "open" ? "Accepting proposals" : "Closed"}</span><span>{job.workplace === "onsite" ? "On-site" : job.workplace === "hybrid" ? "Hybrid" : "Remote"}</span></div>
          <h1>{job.title}</h1>
          <p className="job-published">Published {new Date(job.published_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
          <div className="job-detail-copy"><h2>Project brief</h2><p>{job.description}</p></div>
          {!isOwner ? (
            <section className="moderation-report-targets">
              <ReportForm targetType="job" targetId={job.id} label="Report this job"/>
              <ReportForm targetType="profile" targetId={job.client_id} label="Report the client profile"/>
            </section>
          ) : null}
          {isOwner ? <section className="proposal-review-section">
            <div className="proposal-review-heading"><div><p className="section-kicker">CLIENT REVIEW</p><h2>Freelancer proposals</h2></div><div className="job-owner-actions"><span>{proposals.length} received</span><Link className="text-link" href={"/jobs/" + job.id + "/edit"}>Edit job <span aria-hidden="true">↗</span></Link></div></div>
            {proposals.length > 0 ? <div className="proposal-review-list">{proposals.map((proposal) => {
              const profile = applicantProfiles[proposal.freelancer_id];
              const canReview = job.status === "open" && (proposal.status === "submitted" || proposal.status === "shortlisted");
              return <article className="proposal-card" key={proposal.id}>
                <div className="proposal-card-heading"><div><strong>{profile?.display_name ?? "Freelancer"}</strong>{profile?.handle ? <span>@{profile.handle}</span> : null}{profile?.headline ? <p>{profile.headline}</p> : null}</div><span className={"proposal-status proposal-status-" + proposal.status}>{proposal.status.replace("_", " ")}</span></div>
                <p className="proposal-letter">{proposal.cover_letter}</p>
                <div className="proposal-card-facts"><span>{formatMoney(Number(proposal.proposed_budget), job.currency)}</span><span>{proposal.estimated_days} day estimate</span></div>
                <div className="proposal-decision-actions">
                  {proposal.status === "submitted" || proposal.status === "shortlisted" || proposal.status === "accepted" ? <ConversationStartForm proposalId={proposal.id} label="Message freelancer" compact/> : null}
                  {canReview ? <>
                  <form action={reviewProposalAction}><input type="hidden" name="proposalId" value={proposal.id}/><button type="submit" name="decision" value="shortlisted" className="button button-outline">Shortlist</button></form>
                  <form action={reviewProposalAction}><input type="hidden" name="proposalId" value={proposal.id}/><button type="submit" name="decision" value="rejected" className="button button-outline">Reject</button></form>
                  <form action={reviewProposalAction}><input type="hidden" name="proposalId" value={proposal.id}/><button type="submit" name="decision" value="accepted" className="button button-accent">Accept proposal ↗</button></form>
                </> : null}
                </div>
              </article>;
            })}</div> : <div className="proposal-empty"><p>No proposals have been submitted yet. Freelancers can respond while this job is open.</p></div>}
            {job.status === "open" ? <form action={setJobStatusAction}><input type="hidden" name="jobId" value={job.id}/><input type="hidden" name="status" value="closed"/><button className="button button-outline" type="submit">Close job</button></form> : proposals.some((proposal) => proposal.status === "accepted") ? <p className="job-closed-note">A proposal has been accepted and this job is complete. It cannot be reopened.</p> : <form action={setJobStatusAction}><input type="hidden" name="jobId" value={job.id}/><input type="hidden" name="status" value="open"/><button className="button button-outline" type="submit">Reopen job</button></form>}
          </section> : null}
        </article>
        <aside className="job-detail-sidebar"><div className="job-budget-panel">
          <p className="section-kicker">PROJECT BUDGET</p><strong>{formatMoney(Number(job.budget_min), job.currency)} – {formatMoney(Number(job.budget_max), job.currency)}</strong><span>{job.budget_type === "hourly" ? "Hourly range" : "Fixed-price range"}</span><div className="job-budget-divider"></div>
          {!isOwner && myProposal && (myProposal.status === "submitted" || myProposal.status === "shortlisted" || myProposal.status === "accepted") ? <div className="proposal-form-block"><h2>Your proposal is in.</h2><p>Status: {myProposal.status.replace("_", " ")}. Continue the discussion directly with the client.</p><ConversationStartForm proposalId={myProposal.id} label="Message client"/></div> : job.status === "open" && !isOwner ? accountType === "freelancer" || accountType === "both" ? <div className="proposal-form-block"><h2>Send a proposal</h2><p>Tell the client how you will deliver this project.</p><ProposalForm jobId={job.id} currency={job.currency}/></div> : userId ? <p className="job-sidebar-note">A freelancer or dual-role account is required to submit a proposal. <Link href="/profile">Update your profile</Link>.</p> : <div className="proposal-form-block"><h2>Interested in this project?</h2><p>Sign in with a freelancer account to send your proposal.</p><Link className="button button-dark" href="/sign-in">Sign in to apply ↗</Link></div> : job.status === "closed" ? <p className="job-sidebar-note">This project is no longer accepting proposals.</p> : <p className="job-sidebar-note">This is your job post. Review proposals from the client panel.</p>}
        </div></aside>
      </div>
    </div></section>
  );
}
