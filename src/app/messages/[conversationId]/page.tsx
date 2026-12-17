import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MessageForm } from "@/components/marketplace/message-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Conversation",
  description: "Private messages between LANCERIVO marketplace participants.",
};

interface ConversationPageProps {
  params: Promise<{ conversationId: string }>;
}

interface MessageRow {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

interface MemberRow {
  member_id: string;
}

export default async function ConversationPage({ params }: ConversationPageProps) {
  const { conversationId } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="inbox-page section-space"><div className="container"><div className="auth-unavailable"><h1>Private messages are not connected yet.</h1><p>Connect the LANCERIVO database to open conversation threads.</p><Link className="button button-dark" href="/messages">Back to messages</Link></div></div></section>;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data: conversation, error } = await supabase
    .from("conversations")
    .select("id,proposal_id,gig_order_id,created_at")
    .eq("id", conversationId)
    .maybeSingle();
  if (error || !conversation) notFound();

  const [{ data: messageRows }, { data: memberRows }] = await Promise.all([
    supabase
      .from("messages")
      .select("id,sender_id,body,created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(200),
    supabase
      .from("conversation_members")
      .select("member_id")
      .eq("conversation_id", conversationId)
      .neq("member_id", userId),
  ]);

  const messages = (messageRows ?? []) as MessageRow[];
  const members = (memberRows ?? []) as MemberRow[];
  const peerId = members[0]?.member_id;
  let peerName = "LANCERIVO member";
  if (peerId) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name,handle")
      .eq("id", peerId)
      .maybeSingle();
    peerName = profile?.display_name ?? peerName;
  }

  const contextLink = conversation.proposal_id
    ? "/jobs"
    : conversation.gig_order_id
      ? "/orders/" + conversation.gig_order_id
      : "/messages";

  return (
    <section className="conversation-page section-space">
      <div className="container conversation-container">
        <Link className="text-link job-back-link" href="/messages">← Back to inbox</Link>
        <div className="conversation-header">
          <div className="conversation-avatar" aria-hidden="true">{peerName.slice(0, 1).toUpperCase()}</div>
          <div>
            <p className="section-kicker">{conversation.proposal_id ? "PROJECT CONVERSATION" : "SERVICE ORDER CONVERSATION"}</p>
            <h1>{peerName}</h1>
            <Link className="text-link" href={contextLink}>{conversation.proposal_id ? "Related job" : "Related service order"} <span aria-hidden="true">↗</span></Link>
          </div>
        </div>

        <div className="conversation-thread" aria-label="Conversation messages">
          {messages.length > 0 ? messages.map((message) => {
            const mine = message.sender_id === userId;
            return (
              <article className={mine ? "message-bubble message-bubble-mine" : "message-bubble"} key={message.id}>
                <p>{message.body}</p>
                <span>{mine ? "You" : peerName} · {new Date(message.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              </article>
            );
          }) : <div className="conversation-empty"><p>This conversation is ready. Send a clear first message to get the work moving.</p></div>}
        </div>
        <MessageForm conversationId={conversationId}/>
        <p className="conversation-privacy-note">Only the two participants connected to this proposal or order can read and send messages here.</p>
      </div>
    </section>
  );
}
