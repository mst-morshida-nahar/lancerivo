"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthActionState } from "@/lib/auth/action-state";
import { validateConversationContextInput, validateMessageInput } from "@/lib/marketplace/messaging-validation.mjs";
import { mapConversationRecordForInsert, mapMessageRecordForInsert } from "@/lib/marketplace/messaging-persistence.mjs";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getMessagingMember() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, userId: null };

  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string") return { supabase, userId: null };
  return { supabase, userId };
}

export async function startConversationAction(formData: FormData): Promise<void> {
  const validation = validateConversationContextInput({
    proposalId: formValue(formData, "proposalId"),
    gigOrderId: formValue(formData, "gigOrderId"),
  });
  if (!validation.values) redirect("/messages?error=invalid-context");

  const member = await getMessagingMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");

  const { data: conversation, error } = await member.supabase
    .from("conversations")
    .insert(mapConversationRecordForInsert(member.userId, validation.values))
    .select("id")
    .single();

  if (error?.code === "23505") {
    let existingQuery = member.supabase.from("conversations").select("id");
    existingQuery = validation.values.proposalId
      ? existingQuery.eq("proposal_id", validation.values.proposalId)
      : existingQuery.eq("gig_order_id", validation.values.gigOrderId);

    const { data: existing } = await existingQuery.maybeSingle();
    if (existing?.id) redirect("/messages/" + existing.id);
  }

  if (error || !conversation) {
    const fallback = validation.values.proposalId
      ? "/jobs?error=conversation-unavailable"
      : "/orders?error=conversation-unavailable";
    redirect(fallback);
  }

  revalidatePath("/messages");
  redirect("/messages/" + conversation.id);
}

export async function sendMessageAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const conversationId = formValue(formData, "conversationId");
  if (!UUID_PATTERN.test(conversationId)) {
    return { status: "error", message: "This conversation link is invalid." };
  }

  const validation = validateMessageInput({ body: formValue(formData, "body") });
  if (!validation.values) {
    return { status: "error", message: "Write a message before sending.", fieldErrors: validation.errors };
  }

  const member = await getMessagingMember();
  if (!member.supabase || !member.userId) {
    return { status: "error", message: "Sign in again to send a message." };
  }

  const { error } = await member.supabase
    .from("messages")
    .insert(mapMessageRecordForInsert(conversationId, member.userId, validation.values));

  if (error) {
    return {
      status: "error",
      message: "This message could not be sent. Only members of this conversation can reply.",
    };
  }

  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
  return { status: "success", message: "Message sent." };
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const notificationId = formValue(formData, "notificationId");
  if (!UUID_PATTERN.test(notificationId)) redirect("/notifications");

  const member = await getMessagingMember();
  if (!member.supabase || !member.userId) redirect("/sign-in");

  await member.supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_id", member.userId);

  revalidatePath("/notifications");
  redirect("/notifications");
}
