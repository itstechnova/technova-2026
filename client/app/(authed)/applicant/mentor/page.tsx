import type { Metadata } from "next";
import { RoleApplicationPage } from "@/components/application/RoleApplicationPage";

export const metadata: Metadata = { title: "Mentor application · TechNova" };

export default async function MentorApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { submitted } = await searchParams;
  return <RoleApplicationPage role="mentor" justSubmitted={submitted !== undefined} />;
}
