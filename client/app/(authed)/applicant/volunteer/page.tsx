import type { Metadata } from "next";
import { RoleApplicationPage } from "@/components/application/RoleApplicationPage";

export const metadata: Metadata = { title: "Volunteer application · TechNova" };

export default async function VolunteerApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { submitted } = await searchParams;
  return <RoleApplicationPage role="volunteer" justSubmitted={submitted !== undefined} />;
}
