import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { ProfileForm, type ProfileFormValues } from "@/components/auth/profile-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your Profile",
  description: "Manage your LANCERIVO member profile.",
};

export default async function ProfilePage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <AuthUnavailable heading="Profile setup is almost ready." />;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/sign-in");

  const { data, error } = await supabase
    .from("profiles")
    .select("display_name,handle,headline,country_code,bio,skills,portfolio_url")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    return (
      <section className="profile-page section-space">
        <div className="container">
          <div className="auth-unavailable">
            <h1>Your profile could not be loaded.</h1>
            <p>The profile migration must be applied to the LANCERIVO Supabase project before editing profiles.</p>
          </div>
        </div>
      </section>
    );
  }

  const profile = (data ?? {
    display_name: "",
    handle: null,
    headline: null,
    country_code: null,
    bio: "",
    skills: [],
    portfolio_url: null,
  }) as ProfileFormValues;

  return (
    <section className="profile-page section-space">
      <div className="container">
        <div className="profile-page-heading">
          <p className="section-kicker">YOUR PUBLIC PRESENCE</p>
          <h1>Make your experience<br /><span>easy to understand.</span></h1>
          <p>Tell clients and collaborators who you are, what you do, and where they can see your work.</p>
        </div>
        <ProfileForm profile={profile} />
      </div>
    </section>
  );
}
