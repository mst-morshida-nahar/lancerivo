import { reviewModerationReportAction } from "@/app/actions/moderation";

interface ModerationReviewFormProps {
  reportId: string;
  status: "open" | "reviewing";
}

export function ModerationReviewForm({ reportId, status }: ModerationReviewFormProps) {
  return (
    <form className="moderation-review-form" action={reviewModerationReportAction}>
      <input type="hidden" name="reportId" value={reportId}/>
      <div className="moderation-review-fields">
        <label>
          <span>Decision</span>
          <select name="decision" defaultValue={status === "open" ? "reviewing" : "resolved"}>
            {status === "open" ? <option value="reviewing">Mark reviewing</option> : null}
            <option value="resolved">Resolve report</option>
            <option value="dismissed">Dismiss report</option>
          </select>
        </label>
        <label>
          <span>Target action</span>
          <select name="action" defaultValue="none">
            <option value="none">No listing change</option>
            <option value="hide_target">Hide reported item (resolve only)</option>
          </select>
        </label>
      </div>
      <label className="moderation-note-label">
        <span>Resolution note</span>
        <textarea name="resolutionNote" rows={3} minLength={10} maxLength={1000} required placeholder="Record what was checked and why this decision was made."/>
      </label>
      <button className="button button-dark" type="submit">Save moderation decision ↗</button>
    </form>
  );
}
