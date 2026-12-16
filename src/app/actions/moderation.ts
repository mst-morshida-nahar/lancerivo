"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthActionState } from "@/lib/auth/action-state";
import {
  validateModerationReportInput,
  validateModerationReviewInput,
} from "@/lib/marketplace/moderation-validation.mjs";
import {
  mapModerationReportForInsert,
  mapModerationReviewForUpdate,
} from "@/lib/marketplace/moderation-persistence.mjs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function getModerationMember() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, userId: null };

  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string") return { supabase, userId: null };
  return { supabase, userId };
}

export async function submitModerationReportAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const validation = validateModerationReportInput({
    targetType: formValue(formData, "targetType"),
    targetId: formValue(formData, "targetId"),
    reason: formValue(formData, "reason"),
    details: formValue(formData, "details"),
  });

  if (!validation.values) {
    return {
      status: "error",
      message: "Please review the report details.",
      fieldErrors: validation.errors,
    };
  }

  const member = await getModerationMember();
  if (!member.supabase) {
    return { status: "error", message: "Reporting is not connected until the LANCERIVO database is configured." };
  }
  if (!member.userId) {
    return { status: "error", message: "Sign in before submitting a report." };
  }

  const { error } = await member.supabase
    .from("moderation_reports")
    .insert(mapModerationReportForInsert(member.userId, validation.values));

  if (error?.code === "23505") {
    return { status: "error", message: "You already have an active report for this item. You can follow its status in the Admin report history." };
  }
  if (error) {
    return { status: "error", message: "We could not submit this report. The item may no longer exist; refresh and try again." };
  }

  revalidatePath("/admin");
  return { status: "success", message: "Your report has been submitted for review. Thank you for helping keep LANCERIVO safe." };
}

export async function reviewModerationReportAction(formData: FormData): Promise<void> {
  const reportId = formValue(formData, "reportId");
  if (!UUID_PATTERN.test(reportId)) redirect("/admin?error=invalid-report");

  const validation = validateModerationReviewInput({
    decision: formValue(formData, "decision"),
    action: formValue(formData, "action"),
    resolutionNote: formValue(formData, "resolutionNote"),
  });
  if (!validation.values) redirect("/admin?error=invalid-review");

  const member = await getModerationMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");

  const { data: adminState, error: adminError } = await member.supabase.rpc("is_current_admin");
  if (adminError || adminState !== true) redirect("/dashboard?error=admin-access-required");

  const review = mapModerationReviewForUpdate(validation.values);
  const { error } = await member.supabase.rpc("review_moderation_report", {
    p_report_id: reportId,
    p_decision: review.status,
    p_action: review.action,
    p_resolution_note: review.resolution_note,
  });

  if (error) redirect("/admin?error=review-failed");

  revalidatePath("/admin");
  revalidatePath("/jobs");
  revalidatePath("/gigs");
  revalidatePath("/dashboard");
  redirect("/admin?updated=report");
}
