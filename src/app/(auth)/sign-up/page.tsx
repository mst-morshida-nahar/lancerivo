import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Create an Account",
  description: "Join LANCERIVO as a client, freelancer, or both.",
};

export default function SignUpPage() {
  return (
    <section className="auth-page section-space">
      <div className="container auth-page-grid">
        <div className="auth-aside">
          <span className="auth-aside-number">L / 01</span>
          <h2>One account.<br /><span>More ways to work.</span></h2>
          <p>Find projects, offer services, or switch sides when the right opportunity comes along.</p>
          <div className="auth-aside-line"><span></span> BUILT FOR INDEPENDENT TALENT</div>
        </div>
        <SignUpForm />
      </div>
    </section>
  );
}
