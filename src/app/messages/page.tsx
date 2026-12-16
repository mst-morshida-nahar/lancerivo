import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Messages",
  description: "Private project and service-order conversations on LANCERIVO.",
};

interface ConversationRow {
  id: string;
  proposal_id: string | null;
  gig_order_id: string | null;
  last_message_at: string;
}

interface MemberRow {
  conversation_id: string;
  member_id: string;
}

interface MessageRow {
  conversation_id: string;
  body: string;
  created_at: string;
}

interface ProfileRow {
  id: string;
  display_name: string;
  handle: string | null;
}

export default async function MessagesPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Your inbox is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("conversations")
    .select("id,proposal_id,gig_order_id,last_message_at")
    .order("last_message_at", { ascending: false })
    .limit(50);
  const conversations = (data ?? []) as ConversationRow[];
  const conversationIds = conversations.map((item) => item.id);

  let members: MemberRow[] = [];
  let peers: ProfileRow[] = [];
  const lastMessages = new Map<string, MessageRow>();

  if (conversationIds.length > 0) {
    const [{ data: memberRows }, { data: messageRows }] = await Promise.all([
      supabase
        .from("conversation_members")
        .select("conversation_id,member_id")
        .in("conversation_id", conversationIds)
        .neq("member_id", userId),
      supabase
        .from("messages")
        .select("conversation_id,body,created_at")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false })
        .limit(300),
    ]);

    members = (memberRows ?? []) as MemberRow[];
    const peerIds = [...new Set(members.map((item) => item.member_id))];
    if (peerIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id,display_name,handle")
        .in("id", peerIds);
      peers = (profiles ?? []) as ProfileRow[];
    }

    for (const message of (messageRows ?? []) as MessageRow[]) {
      if (!lastMessages.has(message.conversation_id)) lastMessages.set(message.conversation_id, message);
    }
  }

  const peerById = new Map(peers.map((profile) => [profile.id, profile]));
  const peerByConversation = new Map<string, ProfileRow>();
  for (const item of members) {
    const peer = peerById.get(item.member_id);
    if (peer) peerByConversation.set(item.conversation_id, peer);
  }

  return (
    <section className="inbox-page section-space">
      <div className="container">
        <div className="inbox-heading">
          <div>
            <p className="section-kicker">PRIVATE WORKSPACE</p>
            <h1>Conversations<br /><span>that move work forward.</span></h1>
            <p>Your private conversations stay between the two members connected to a proposal or service order.</p>
          </div>
          <Link className="button button-outline" href="/notifications">View notifications</Link>
        </div>

        {error ? <p className="form-message form-message-error">Your inbox could not be loaded. Refresh and try again.</p> : null}
        {conversations.length > 0 ? (
          <div className="conversation-list">
            {conversations.map((conversation) => {
              const peer = peerByConversation.get(conversation.id);
              const lastMessage = lastMessages.get(conversation.id);
              const contextLabel = conversation.proposal_id ? "PROJECT PROPOSAL" : "SERVICE ORDER";
              return (
                <Link className="conversation-list-item" href={"/messages/" + conversation.id} key={conversation.id}>
                  <div className="conversation-avatar" aria-hidden="true">{(peer?.display_name ?? "M").slice(0, 1).toUpperCase()}</div>
                  <div className="conversation-list-content">
                    <div className="conversation-list-top">
                      <strong>{peer?.display_name ?? "LANCERIVO member"}</strong>
                      <span>{contextLabel}</span>
                    </div>
                    <p>{lastMessage?.body ?? "Conversation started. Send the first message."}</p>
                    {peer?.handle ? <span className="field-hint">@{peer.handle}</span> : null}
                  </div>
                  <span className="conversation-list-arrow" aria-hidden="true">↗</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="auth-unavailable">
            <h2>Your inbox is quiet for now.</h2>
            <p>Conversations become available from a proposal or an order. Only the client and freelancer or buyer and seller can open that thread.</p>
            <Link className="button button-dark" href="/jobs">Explore jobs ↗</Link>
          </div>
        )}
      </div>
    </section>
  );
}
