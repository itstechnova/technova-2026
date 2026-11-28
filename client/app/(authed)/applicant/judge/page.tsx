import type { Metadata } from "next";
import { RoleApplicationPage } from "@/components/application/RoleApplicationPage";

export const metadata: Metadata = { title: "Judge application · TechNova" };

export default function JudgeApplicationPage() {
  return <RoleApplicationPage role="judge" />;
}
