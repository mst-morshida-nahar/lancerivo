"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthActionState } from "@/lib/auth/action-state";
import {
  validateProfileInput,
  validateSignInInput,
  validateSignUpInput,
} from "@/lib/auth/validation.mjs";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function signUpAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const validation = validateSignUpInput({
    fullName: formValue(formData, "fullName"),
    email: formValue(formData, "email"),
    password: formValue(formData, "password"),
    accountType: formValue(formData, "accountType"),
  });

  if (!validation.values) {
    return {
      status: "error",
      message: "Please review the highlighted fields.",
      fieldErrors: validation.errors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Account registration is not connected yet. LANCERIVO needs its Supabase project URL and publishable key.",
    };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const emailRedirectTo = new URL("/auth/callback?next=/profile", appUrl).toString();
  const { data, error } = await supabase.auth.signUp({
    email: validation.values.email,
    password: validation.values.password,
    options: {
      data: {
        full_name: validation.values.fullName,
        account_type: validation.values.accountType,
      },
      emailRedirectTo,
    },
  });

  if (error) {
    return {
      status: "error",
      message: "We could not create your account. Check the details and try again.",
    };
  }

  if (data.session) redirect("/profile");

  return {
    status: "success",
    message: "Your registration was received. Check your inbox for the confirmation link to activate your account.",
  };
}

export async function signInAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const validation = validateSignInInput({
    email: formValue(formData, "email"),
    password: formValue(formData, "password"),
  });

  if (!validation.values) {
    return {
      status: "error",
      message: "Please review the highlighted fields.",
      fieldErrors: validation.errors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Sign in is not connected yet. LANCERIVO needs its Supabase project URL and publishable key.",
    };
  }

  const { error } = await supabase.auth.signInWithPassword(validation.values);
  if (error) {
    return {
      status: "error",
      message: "We could not sign you in. Check your email and password, and confirm your email address if required.",
    };
  }

  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

export async function updateProfileAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const validation = validateProfileInput({
    displayName: formValue(formData, "displayName"),
    handle: formValue(formData, "handle"),
    headline: formValue(formData, "headline"),
    countryCode: formValue(formData, "countryCode"),
    bio: formValue(formData, "bio"),
    skills: formValue(formData, "skills"),
    portfolioUrl: formValue(formData, "portfolioUrl"),
  });

  if (!validation.values) {
    return {
      status: "error",
      message: "Please review the highlighted fields.",
      fieldErrors: validation.errors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { status: "error", message: "Profile editing is not connected yet." };
  }

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") {
    return { status: "error", message: "Your session has expired. Sign in again to edit your profile." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: validation.values.displayName,
      handle: validation.values.handle,
      headline: validation.values.headline || null,
      country_code: validation.values.countryCode,
      bio: validation.values.bio,
      skills: validation.values.skills,
      portfolio_url: validation.values.portfolioUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (error?.code === "23505") {
    return {
      status: "error",
      message: "That profile handle is already in use.",
      fieldErrors: { handle: "Choose another handle." },
    };
  }

  if (error || !data) {
    return {
      status: "error",
      message: "We could not save this profile. Refresh the page and try again.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { status: "success", message: "Your profile has been saved." };
}
