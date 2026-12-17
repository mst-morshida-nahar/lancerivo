"use client";

import { createGigOrderAction } from "@/app/actions/marketplace";

export function GigOrderForm({ packageId }: { packageId: string }) {
  return (
    <form className="gig-order-form" action={createGigOrderAction}>
      <input type="hidden" name="packageId" value={packageId}/>
      <div className="profile-field">
        <label htmlFor={"gig-order-brief-" + packageId}>What do you need?</label>
        <textarea id={"gig-order-brief-" + packageId} name="buyerBrief" rows={4} minLength={40} maxLength={2000} placeholder="Describe your goals, context, requirements, and anything the freelancer should know before starting." required/>
      </div>
      <p className="gig-order-disclaimer">This creates an order request only. Payment and escrow are not enabled in this release.</p>
      <button className="button button-dark" type="submit">Request this package <span aria-hidden="true">↗</span></button>
    </form>
  );
}
