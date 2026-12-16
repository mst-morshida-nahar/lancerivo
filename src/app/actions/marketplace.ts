"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthActionState } from "@/lib/auth/action-state";
import { validateJobInput, validateProposalInput } from "@/lib/marketplace/marketplace-validation.mjs";
import { mapJobRecordForInsert, mapProposalRecordForInsert } from "@/lib/marketplace/persistence.mjs";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function getVerifiedMember() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, userId: null, accountType: null };
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string") return { supabase, userId: null, accountType: null };
  const { data: profile } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
  return { supabase, userId, accountType: profile?.account_type ?? null };
}

export async function createJobAction(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const validation = validateJobInput({
    title: formValue(formData, "title"),
    description: formValue(formData, "description"),
    category: formValue(formData, "category"),
    budgetType: formValue(formData, "budgetType"),
    budgetMin: formValue(formData, "budgetMin"),
    budgetMax: formValue(formData, "budgetMax"),
    currency: formValue(formData, "currency"),
    workplace: formValue(formData, "workplace"),
  });
  if (!validation.values) return { status: "error", message: "Please review the highlighted fields.", fieldErrors: validation.errors };

  const member = await getVerifiedMember();
  if (!member.supabase) return { status: "error", message: "The marketplace database is not connected yet." };
  if (!member.userId) return { status: "error", message: "Sign in before posting a job." };
  if (member.accountType !== "client" && member.accountType !== "both") {
    return { status: "error", message: "Only client accounts can publish jobs. Change your account type in your profile settings if you also hire." };
  }

  const { data, error } = await member.supabase
    .from("jobs")
    .insert(mapJobRecordForInsert(member.userId, validation.values))
    .select("id")
    .single();

  if (error || !data) return { status: "error", message: "We could not publish this job. Refresh the page and try again." };
  revalidatePath("/jobs");
  redirect("/jobs/" + data.id);
}

export async function submitProposalAction(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const jobId = formValue(formData, "jobId");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) {
    return { status: "error", message: "This job link is invalid. Return to the jobs board and open the job again." };
  }

  const validation = validateProposalInput({
    coverLetter: formValue(formData, "coverLetter"),
    proposedBudget: formValue(formData, "proposedBudget"),
    estimatedDays: formValue(formData, "estimatedDays"),
  });
  if (!validation.values) return { status: "error", message: "Please review the highlighted fields.", fieldErrors: validation.errors };

  const member = await getVerifiedMember();
  if (!member.supabase) return { status: "error", message: "The marketplace database is not connected yet." };
  if (!member.userId) return { status: "error", message: "Sign in before sending a proposal." };
  if (member.accountType !== "freelancer" && member.accountType !== "both") {
    return { status: "error", message: "A freelancer or dual-role account is required to apply to jobs." };
  }

  const { data: job } = await member.supabase.from("jobs").select("id,client_id,status").eq("id", jobId).maybeSingle();
  if (!job || job.status !== "open" || job.client_id === member.userId) {
    return { status: "error", message: "This job is no longer accepting proposals." };
  }

  const { error } = await member.supabase
    .from("proposals")
    .insert(mapProposalRecordForInsert(jobId, member.userId, validation.values));
  if (error?.code === "23505") return { status: "error", message: "You have already sent a proposal for this job." };
  if (error) return { status: "error", message: "We could not send your proposal. Refresh the page and try again." };

  revalidatePath("/jobs/" + jobId);
  return { status: "success", message: "Your proposal has been sent to the client." };
}

export async function reviewProposalAction(formData: FormData): Promise<void> {
  const proposalId = formValue(formData, "proposalId");
  const decision = formValue(formData, "decision");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(proposalId)) redirect("/jobs?error=invalid-proposal");
  if (!["shortlisted", "accepted", "rejected"].includes(decision)) redirect("/jobs?error=invalid-decision");

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");
  const { data: proposal } = await member.supabase.from("proposals").select("job_id").eq("id", proposalId).maybeSingle();
  if (!proposal) redirect("/jobs?error=proposal-not-found");

  const { data, error } = await member.supabase.from("proposals")
    .update({ status: decision })
    .eq("id", proposalId)
    .select("id")
    .maybeSingle();

  const jobUrl = "/jobs/" + proposal.job_id;
  if (error?.code === "23505") redirect(jobUrl + "?error=another-proposal-accepted");
  if (error || !data) redirect(jobUrl + "?error=proposal-update-failed");
  revalidatePath(jobUrl);
  revalidatePath("/jobs");
  redirect(jobUrl + "?updated=proposal");
}

export async function setJobStatusAction(formData: FormData): Promise<void> {
  const jobId = formValue(formData, "jobId");
  const status = formValue(formData, "status");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) redirect("/jobs");
  if (status !== "open" && status !== "closed") redirect("/jobs/" + jobId);
  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");

  const { data, error } = await member.supabase.from("jobs")
    .update({ status })
    .eq("id", jobId)
    .select("id")
    .maybeSingle();

  if (error || !data) redirect("/jobs/" + jobId + "?error=job-status-failed");
  revalidatePath("/jobs");
  revalidatePath("/jobs/" + jobId);
  redirect("/jobs/" + jobId);
}


export async function updateJobAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const jobId = formValue(formData, "jobId");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) {
    return { status: "error", message: "This job link is invalid." };
  }

  const validation = validateJobInput({
    title: formValue(formData, "title"),
    description: formValue(formData, "description"),
    category: formValue(formData, "category"),
    budgetType: formValue(formData, "budgetType"),
    budgetMin: formValue(formData, "budgetMin"),
    budgetMax: formValue(formData, "budgetMax"),
    currency: formValue(formData, "currency"),
    workplace: formValue(formData, "workplace"),
  });
  if (!validation.values) {
    return { status: "error", message: "Please review the highlighted fields.", fieldErrors: validation.errors };
  }

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) {
    return { status: "error", message: "Sign in again before editing this job." };
  }

  const { data, error } = await member.supabase
    .from("jobs")
    .update(validation.values)
    .eq("id", jobId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { status: "error", message: "This job could not be updated. Only its original client can edit it." };
  }

  const jobUrl = "/jobs/" + data.id;
  revalidatePath("/jobs");
  revalidatePath(jobUrl);
  redirect(jobUrl);
}
