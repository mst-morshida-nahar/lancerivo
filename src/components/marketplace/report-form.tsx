"use client";

import { useActionState } from "react";
import { submitModerationReportAction } from "@/app/actions/moderation";
import { initialAuthActionState } from "@/lib/auth/action-state";

type ReportTargetType = "job" | "gig" | "profile";

interface ReportFormProps {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
}

export function ReportForm({ targetType, targetId, label = "Report this item" }: ReportFormProps) {
  const [state, formAction, pending] = useActionState(
    submitModerationReportAction,
    initialAuthActionState,
  );

  return (
    <details className="moderation-report">
      <summary>{label}</summary>
      <form className="moderation-report-form" action={formAction} noValidate>
        <input type="hidden" name="targetType" value={targetType}/>
        <input type="hidden" name="targetId" value={targetId}/>
        {state.message ? (
          <p className={state.status === "success" ? "form-message form-message-success" : "form-message form-message-error"} role="status">
            {state.message}
          </p>
        ) : null}
        <div className="profile-field">
          <label htmlFor={"report-reason-" + targetId}>Reason for reporting</label>
          <select id={"report-reason-" + targetId} name="reason" defaultValue="scam" required aria-invalid={Boolean(state.fieldErrors?.reason)}>
            <option value="scam">Scam or payment fraud</option>
            <option value="spam">Spam or irrelevant promotion</option>
            <option value="harassment">Harassment or abusive behaviour</option>
            <option value="misleading">Misleading or false information</option>
            <option value="inappropriate">Inappropriate content</option>
            <option value="other">Other policy concern</option>
          </select>
          {state.fieldErrors?.reason ? <span className="field-error">{state.fieldErrors.reason}</span> : null}
        </div>
        <div className="profile-field">
          <label htmlFor={"report-details-" + targetId}>What happened?</label>
          <textarea id={"report-details-" + targetId} name="details" rows={4} maxLength={2000} minLength={30} placeholder="Explain the specific behaviour or content that should be reviewed." required aria-invalid={Boolean(state.fieldErrors?.details)} aria-describedby={"report-details-error-" + targetId}/>
          {state.fieldErrors?.details ? <span className="field-error" id={"report-details-error-" + targetId}>{state.fieldErrors.details}</span> : null}
        </div>
        {state.message && state.status === "success" ? null : (
          <button className="button button-outline moderation-submit" type="submit" disabled={pending}>
            {pending ? "Submitting report…" : "Submit report"}
          </button>
        )}
      </form>
    </details>
  );
}
