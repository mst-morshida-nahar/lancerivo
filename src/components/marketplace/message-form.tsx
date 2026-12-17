"use client";

import { useActionState } from "react";
import { sendMessageAction } from "@/app/actions/messaging";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export function MessageForm({ conversationId }: { conversationId: string }) {
  const [state, formAction, pending] = useActionState(sendMessageAction, initialAuthActionState);

  return (
    <form className="message-compose-form" action={formAction} noValidate>
      <input type="hidden" name="conversationId" value={conversationId}/>
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
          {state.message}
        </p>
      ) : null}
      <div className="message-compose-fields">
        <div className="profile-field">
          <label htmlFor="message-body">Your message</label>
          <textarea id="message-body" name="body" rows={3} maxLength={4000} placeholder="Write a clear message to the other participant…" required aria-invalid={Boolean(state.fieldErrors?.body)} aria-describedby="message-body-error"/>
          <FieldError id="message-body-error" message={state.fieldErrors?.body}/>
        </div>
        <button className="button button-dark" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send message"} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
