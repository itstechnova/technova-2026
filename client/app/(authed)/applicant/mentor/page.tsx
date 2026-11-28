import type { Metadata } from "next";
import { RoleApplicationPage } from "@/components/application/RoleApplicationPage";

export const metadata: Metadata = { title: "Mentor application · TechNova" };

export default function MentorApplicationPage() {
  return <RoleApplicationPage role="mentor" />;
}
