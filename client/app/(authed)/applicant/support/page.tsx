import { redirect } from "next/navigation";

// The support portal was folded into the one applicant portal; old links land on its Overview.
export default function SupportRedirect() {
  redirect("/applicant/dashboard");
}
