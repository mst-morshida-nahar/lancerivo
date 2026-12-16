import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { GigForm, type GigFormValues } from "@/components/marketplace/gig-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Edit Service",
  description: "Update your LANCERIVO service and package tiers.",
};

interface EditGigPageProps {
  params: Promise<{ gigId: string }>;
}

interface StoredGig extends Omit<GigFormValues, "packages"> {
  id: string;
  freelancer_id: string;
}

interface StoredPackage {
  tier: "basic" | "standard" | "premium";
  title: string;
  description: string;
  price: number;
  currency: string;
  delivery_days: number;
  revisions: number;
}

export default async function EditGigPage({ params }: EditGigPageProps) {
  const { gigId } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Service editing is not connected yet." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("gigs")
    .select("id,freelancer_id,title,description,category,tags")
    .eq("id", gigId)
    .maybeSingle();

  if (error || !data) notFound();
  const gig = data as StoredGig;
  if (gig.freelancer_id !== userId) redirect("/gigs/" + gigId);

  const { data: packageRows } = await supabase
    .from("gig_packages")
    .select("tier,title,description,price,currency,delivery_days,revisions")
    .eq("gig_id", gigId)
    .eq("is_active", true);
  const packages = (packageRows ?? []) as StoredPackage[];

  return (
    <section className="gig-create-page section-space">
      <div className="container">
        <div className="job-create-heading">
          <p className="section-kicker">FREELANCER WORKSPACE / EDIT SERVICE</p>
          <h1>Keep your offer<br /><span>clear and valuable.</span></h1>
          <p>Update the service scope or rework your Basic, Standard, and Premium package prices and deliverables.</p>
        </div>
        <GigForm
          gigId={gig.id}
          initialValues={{
            title: gig.title,
            description: gig.description,
            category: gig.category,
            tags: gig.tags,
            packages: packages.map((item) => ({
              tier: item.tier,
              title: item.title,
              description: item.description,
              price: Number(item.price),
              currency: item.currency,
              delivery_days: item.delivery_days,
              revisions: item.revisions,
            })),
          }}
        />
      </div>
    </section>
  );
}
