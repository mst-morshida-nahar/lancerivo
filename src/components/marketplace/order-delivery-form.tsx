"use client";

import { useActionState } from "react";
import { submitOrderDeliveryAction } from "@/app/actions/marketplace";
import { FieldError } from "@/components/auth/field-error";
import { initialAuthActionState } from "@/lib/auth/action-state";

export function OrderDeliveryForm({ orderId }: { orderId: string }) {
  const [state, formAction, pending] = useActionState(submitOrderDeliveryAction, initialAuthActionState);

  return (
    <form className="order-delivery-form" action={formAction} noValidate>
      <input type="hidden" name="orderId" value={orderId}/>
      {state.message ? (
        <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">{state.message}</p>
      ) : null}
      <div className="profile-field">
        <label htmlFor="order-delivery-message">Delivery note</label>
        <textarea id="order-delivery-message" name="message" rows={5} minLength={40} maxLength={3000} placeholder="Explain what you completed and how the buyer can review the work." required aria-invalid={Boolean(state.fieldErrors?.message)} aria-describedby="order-delivery-message-error"/>
        <FieldError id="order-delivery-message-error" message={state.fieldErrors?.message}/>
      </div>
      <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Submitting delivery…" : "Submit delivery"} <span aria-hidden="true">↗</span></button>
    </form>
  );
}
