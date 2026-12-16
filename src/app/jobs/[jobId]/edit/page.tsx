import type { Metadata } from "next";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { JobForm, type JobFormValues } from "@/components/marketplace/job-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Edit Job",
  description: "Update your LANCERIVO project brief.",
};

interface EditJobPageProps {
  params: Promise<{ jobId: string }>;
}

interface StoredJob extends JobFormValues {
  id: string;
  client_id: string;
}

export default async function EditJobPage({ params }: EditJobPageProps) {
  const { jobId } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Job editing is not connected yet." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("jobs")
    .select("id,client_id,title,description,category,budget_type,budget_min,budget_max,currency,workplace")
    .eq("id", jobId)
    .maybeSingle();

  if (error || !data) notFound();
  const job = data as StoredJob;
  if (job.client_id !== userId) redirect("/jobs/" + jobId);

  return (
    <section className="job-create-page section-space">
      <div className="container">
        <div className="job-create-heading">
          <p className="section-kicker">CLIENT WORKSPACE / EDIT PROJECT</p>
          <h1>Keep the brief<br /><span>clear and current.</span></h1>
          <p>Update the scope, category, work arrangement, or budget. Only the client who posted this job can edit it.</p>
        </div>
        <JobForm
          jobId={job.id}
          initialValues={{
            title: job.title,
            description: job.description,
            category: job.category,
            budget_type: job.budget_type,
            budget_min: Number(job.budget_min),
            budget_max: Number(job.budget_max),
            currency: job.currency,
            workplace: job.workplace,
          }}
        />
        <p className="job-edit-back"><Link className="text-link" href={"/jobs/" + job.id}>Return to job details <span aria-hidden="true">→</span></Link></p>
      </div>
    </section>
  );
}
