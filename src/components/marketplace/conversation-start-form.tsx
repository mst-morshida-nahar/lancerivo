import { startConversationAction } from "@/app/actions/messaging";

interface ConversationStartFormProps {
  proposalId?: string;
  gigOrderId?: string;
  label?: string;
  compact?: boolean;
}

export function ConversationStartForm({
  proposalId,
  gigOrderId,
  label = "Message",
  compact = false,
}: ConversationStartFormProps) {
  if (Boolean(proposalId) === Boolean(gigOrderId)) return null;

  return (
    <form action={startConversationAction} className="conversation-start-form">
      {proposalId ? <input type="hidden" name="proposalId" value={proposalId}/> : null}
      {gigOrderId ? <input type="hidden" name="gigOrderId" value={gigOrderId}/> : null}
      <button className={compact ? "button button-outline button-small" : "button button-outline"} type="submit">
        {label} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
