"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthActionState } from "@/lib/auth/action-state";
import { validateJobInput, validateProposalInput } from "@/lib/marketplace/marketplace-validation.mjs";
import { mapJobRecordForInsert, mapProposalRecordForInsert } from "@/lib/marketplace/persistence.mjs";
import { validateGigInput, validateGigOrderInput, validateOrderDeliveryInput, canTransitionGigOrder, isGigOrderStatus } from "@/lib/marketplace/gigs-validation.mjs";
import { mapGigRecordForInsert, mapGigPackageRecordsForInsert, mapGigOrderRecordForInsert, mapOrderDeliveryRecordForInsert } from "@/lib/marketplace/gigs-persistence.mjs";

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


const GIG_PACKAGE_TIERS = ["basic", "standard", "premium"] as const;

function readGigFormValues(formData: FormData) {
  const packages = GIG_PACKAGE_TIERS.flatMap((tier) => {
    const prefix = "package" + tier[0].toUpperCase() + tier.slice(1);
    const title = formValue(formData, prefix + "Title");
    const description = formValue(formData, prefix + "Description");
    const price = formValue(formData, prefix + "Price");
    const deliveryDays = formValue(formData, prefix + "DeliveryDays");
    const revisions = formValue(formData, prefix + "Revisions");
    const currency = formValue(formData, prefix + "Currency") || "USD";
    if (![title, description, price, deliveryDays, revisions].some((value) => value.trim().length > 0)) return [];
    return [{ tier, title, description, price, currency, deliveryDays, revisions }];
  });

  return {
    title: formValue(formData, "title"),
    description: formValue(formData, "description"),
    category: formValue(formData, "category"),
    tags: formValue(formData, "tags"),
    packages,
  };
}

async function saveGigPackages(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  gigId: string,
  packages: NonNullable<ReturnType<typeof validateGigInput>["values"]>["packages"],
) {
  const { data: currentPackages, error: currentError } = await supabase
    .from("gig_packages")
    .select("id,tier")
    .eq("gig_id", gigId);

  if (currentError) return currentError;

  const existingByTier = new Map((currentPackages ?? []).map((item) => [item.tier, item.id]));
  const writes = await Promise.all(packages.map(async (item) => {
    const existingId = existingByTier.get(item.tier);
    if (existingId) {
      return supabase.from("gig_packages").update({
        title: item.title,
        description: item.description,
        price: item.price,
        currency: item.currency,
        delivery_days: item.deliveryDays,
        revisions: item.revisions,
        is_active: true,
      }).eq("id", existingId);
    }

    return supabase.from("gig_packages").insert(
      mapGigPackageRecordsForInsert(gigId, [item])[0],
    );
  }));

  const activeTiers = new Set(packages.map((item) => item.tier));
  const inactiveTiers = GIG_PACKAGE_TIERS.filter((tier) => !activeTiers.has(tier));
  const deactivate = inactiveTiers.length > 0
    ? await supabase.from("gig_packages").update({ is_active: false }).eq("gig_id", gigId).in("tier", [...inactiveTiers])
    : null;

  return writes.find((item) => item.error)?.error ?? deactivate?.error ?? null;
}

export async function createGigAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const validation = validateGigInput(readGigFormValues(formData));
  if (!validation.values) {
    return { status: "error", message: "Please review the service and package details.", fieldErrors: validation.errors };
  }

  const member = await getVerifiedMember();
  if (!member.supabase) return { status: "error", message: "The marketplace database is not connected yet." };
  if (!member.userId) return { status: "error", message: "Sign in before publishing a service." };
  if (member.accountType !== "freelancer" && member.accountType !== "both") {
    return { status: "error", message: "A freelancer or dual-role account is required to publish services." };
  }

  const { data: gig, error } = await member.supabase
    .from("gigs")
    .insert(mapGigRecordForInsert(member.userId, validation.values))
    .select("id")
    .single();

  if (error || !gig) {
    return { status: "error", message: "We could not create this service. Refresh and try again." };
  }

  const packageError = await saveGigPackages(member.supabase, gig.id, validation.values.packages);
  if (packageError) {
    return {
      status: "error",
      message: "Your service draft was saved, but its packages could not be completed. Open My Gigs to finish it.",
    };
  }

  const { error: publishError } = await member.supabase
    .from("gigs")
    .update({ status: "published" })
    .eq("id", gig.id);

  if (publishError) {
    return { status: "error", message: "Your service draft is saved, but it could not be published yet. Review its packages and try again." };
  }

  revalidatePath("/gigs");
  revalidatePath("/dashboard/gigs");
  redirect("/gigs/" + gig.id);
}

export async function updateGigAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const gigId = formValue(formData, "gigId");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(gigId)) {
    return { status: "error", message: "This service link is invalid." };
  }

  const validation = validateGigInput(readGigFormValues(formData));
  if (!validation.values) {
    return { status: "error", message: "Please review the service and package details.", fieldErrors: validation.errors };
  }

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) return { status: "error", message: "Sign in again before editing this service." };

  const { data: gig, error } = await member.supabase
    .from("gigs")
    .update({
      title: validation.values.title,
      description: validation.values.description,
      category: validation.values.category,
      tags: validation.values.tags,
    })
    .eq("id", gigId)
    .select("id")
    .maybeSingle();

  if (error || !gig) {
    return { status: "error", message: "Only the original freelancer can edit this service." };
  }

  const packageError = await saveGigPackages(member.supabase, gigId, validation.values.packages);
  if (packageError) {
    return { status: "error", message: "Service details were saved, but some package changes failed. Review your packages and save again." };
  }

  revalidatePath("/gigs");
  revalidatePath("/gigs/" + gigId);
  revalidatePath("/dashboard/gigs");
  redirect("/gigs/" + gigId);
}

export async function setGigStatusAction(formData: FormData): Promise<void> {
  const gigId = formValue(formData, "gigId");
  const status = formValue(formData, "status");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(gigId)) redirect("/dashboard/gigs");
  if (status !== "published" && status !== "paused") redirect("/gigs/" + gigId);

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");

  const { data, error } = await member.supabase
    .from("gigs")
    .update({ status })
    .eq("id", gigId)
    .select("id")
    .maybeSingle();

  if (error || !data) redirect("/gigs/" + gigId + "?error=status-update-failed");
  revalidatePath("/gigs");
  revalidatePath("/dashboard/gigs");
  revalidatePath("/gigs/" + gigId);
  redirect("/dashboard/gigs");
}

export async function createGigOrderAction(formData: FormData): Promise<void> {
  const packageId = formValue(formData, "packageId");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(packageId)) {
    redirect("/gigs?error=invalid-package");
  }

  const validation = validateGigOrderInput({ buyerBrief: formValue(formData, "buyerBrief") });
  if (!validation.values) redirect("/gigs?error=invalid-order-brief");

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");
  if (member.accountType !== "client" && member.accountType !== "both") redirect("/profile?error=client-account-required");

  const { data: packageItem } = await member.supabase
    .from("gig_packages")
    .select("id,gig_id")
    .eq("id", packageId)
    .eq("is_active", true)
    .maybeSingle();

  if (!packageItem) redirect("/gigs?error=package-unavailable");

  const { data: gig } = await member.supabase
    .from("gigs")
    .select("id,status,freelancer_id")
    .eq("id", packageItem.gig_id)
    .eq("status", "published")
    .maybeSingle();

  if (!gig || gig.freelancer_id === member.userId) redirect("/gigs?error=package-unavailable");

  const { data: order, error } = await member.supabase
    .from("gig_orders")
    .insert(mapGigOrderRecordForInsert(member.userId, gig.id, packageId, validation.values))
    .select("id")
    .single();

  if (error || !order) redirect("/gigs/" + gig.id + "?error=order-create-failed");
  revalidatePath("/orders");
  redirect("/orders/" + order.id);
}

export async function updateGigOrderStatusAction(formData: FormData): Promise<void> {
  const orderId = formValue(formData, "orderId");
  const nextStatus = formValue(formData, "status");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) redirect("/orders");
  const allowedStatuses = new Set(["accepted", "in_progress", "revision_requested", "completed", "cancelled"]);
  if (!allowedStatuses.has(nextStatus) || !isGigOrderStatus(nextStatus)) redirect("/orders/" + orderId);

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");

  const { data: order } = await member.supabase
    .from("gig_orders")
    .select("id,buyer_id,seller_id,status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) redirect("/orders?error=order-not-found");
  const actor = order.seller_id === member.userId ? "seller" : order.buyer_id === member.userId ? "buyer" : null;
  if (!actor || !canTransitionGigOrder(order.status, nextStatus, actor)) {
    redirect("/orders/" + orderId + "?error=invalid-transition");
  }

  const { data, error } = await member.supabase
    .from("gig_orders")
    .update({ status: nextStatus })
    .eq("id", orderId)
    .select("id")
    .maybeSingle();

  if (error || !data) redirect("/orders/" + orderId + "?error=update-failed");
  revalidatePath("/orders");
  revalidatePath("/orders/" + orderId);
  redirect("/orders/" + orderId);
}

export async function submitOrderDeliveryAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const orderId = formValue(formData, "orderId");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
    return { status: "error", message: "This order link is invalid." };
  }

  const validation = validateOrderDeliveryInput({ message: formValue(formData, "message") });
  if (!validation.values) {
    return { status: "error", message: "Please add a complete delivery note.", fieldErrors: validation.errors };
  }

  const member = await getVerifiedMember();
  if (!member.supabase || !member.userId) {
    return { status: "error", message: "Sign in again before sending a delivery." };
  }

  const { data: order } = await member.supabase
    .from("gig_orders")
    .select("id,seller_id,status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order || order.seller_id !== member.userId || !["in_progress", "revision_requested"].includes(order.status)) {
    return { status: "error", message: "Only the seller can deliver an order that is in progress or awaiting a revision." };
  }

  const { error } = await member.supabase
    .from("order_deliveries")
    .insert(mapOrderDeliveryRecordForInsert(orderId, member.userId, validation.values));

  if (error) {
    return { status: "error", message: "We could not submit this delivery. Refresh the order and try again." };
  }

  revalidatePath("/orders");
  revalidatePath("/orders/" + orderId);
  return { status: "success", message: "Your delivery has been submitted to the buyer." };
}
