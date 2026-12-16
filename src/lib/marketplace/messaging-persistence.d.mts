import type { ConversationContextValues, MessageValues } from "./messaging-validation.mjs";

export function mapConversationRecordForInsert(creatorId: string, context: ConversationContextValues): {
  created_by: string;
  proposal_id: string | null;
  gig_order_id: string | null;
};

export function mapMessageRecordForInsert(conversationId: string, senderId: string, values: MessageValues): {
  conversation_id: string;
  sender_id: string;
  body: string;
};
