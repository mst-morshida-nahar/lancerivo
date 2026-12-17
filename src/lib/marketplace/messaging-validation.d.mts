export interface MessagingValidationResult<T> {
  values: T | null;
  errors: Record<string, string>;
}
export interface ConversationContextValues {
  proposalId: string | null;
  gigOrderId: string | null;
}
export interface MessageValues {
  body: string;
}
export function validateConversationContextInput(input?: Record<string, unknown>): MessagingValidationResult<ConversationContextValues>;
export function validateMessageInput(input?: Record<string, unknown>): MessagingValidationResult<MessageValues>;
