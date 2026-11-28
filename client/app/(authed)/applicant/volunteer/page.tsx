import type { Metadata } from "next";
import { RoleApplicationPage } from "@/components/application/RoleApplicationPage";

export const metadata: Metadata = { title: "Volunteer application · TechNova" };

export default function VolunteerApplicationPage() {
  return <RoleApplicationPage role="volunteer" />;
}
