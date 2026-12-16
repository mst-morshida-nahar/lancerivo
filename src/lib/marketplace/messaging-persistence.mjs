export function mapConversationRecordForInsert(creatorId, context) {
  return {
    created_by: creatorId,
    proposal_id: context.proposalId,
    gig_order_id: context.gigOrderId,
  };
}

export function mapMessageRecordForInsert(conversationId, senderId, values) {
  return {
    conversation_id: conversationId,
    sender_id: senderId,
    body: values.body,
  };
}
