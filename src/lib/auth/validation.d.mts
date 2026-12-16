export type AccountType = "client" | "freelancer" | "both";
export interface ValidationResult<T> {
  values: T | null;
  errors: Record<string, string>;
}
export interface SignUpValues {
  fullName: string;
  email: string;
  password: string;
  accountType: AccountType;
}
export interface SignInValues {
  email: string;
  password: string;
}
export interface ProfileValues {
  displayName: string;
  handle: string | null;
  headline: string;
  countryCode: string | null;
  bio: string;
  skills: string[];
  portfolioUrl: string | null;
}
export function validateSignUpInput(input?: Record<string, unknown>): ValidationResult<SignUpValues>;
export function validateSignInInput(input?: Record<string, unknown>): ValidationResult<SignInValues>;
export function validateProfileInput(input?: Record<string, unknown>): ValidationResult<ProfileValues>;
