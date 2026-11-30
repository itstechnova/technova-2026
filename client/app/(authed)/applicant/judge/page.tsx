import type { Metadata } from "next";
import { RoleApplicationPage } from "@/components/application/RoleApplicationPage";

export const metadata: Metadata = { title: "Judge application · TechNova" };

export default async function JudgeApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { submitted } = await searchParams;
  return <RoleApplicationPage role="judge" justSubmitted={submitted !== undefined} />;
}
