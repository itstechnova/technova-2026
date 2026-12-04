import type { Metadata } from "next";
import { Hero } from "@/components/get-involved/Hero";
import { MoreRoles } from "@/components/get-involved/MoreRoles";
import { Roles } from "@/components/get-involved/Roles";
import { MlhBadge } from "@/components/landing/MlhBadge";
import { ExtensionBanner } from "@/components/landing/deadline";
import { Nav } from "@/components/landing/Nav";
import { Sky } from "@/components/landing/Sky";
import { SiteFooter } from "@/components/SiteFooter";
import { SpaceBackdrop } from "@/components/portal/ui";
import { GET_INVOLVED_PATH } from "@/lib/roles";

// The public role guide (Figma "08 · Mentor, volunteer & judge portal", frame 231:194): what
// volunteers, mentors and judges do, and a door into each one's application.

export const metadata: Metadata = {
  title: "Get involved: volunteer, mentor or judge",
  description:
    "Not hacking? Help run TechNova 6 as a volunteer, mentor or judge on January 22-24, 2027 at the University of Waterloo. Applications close December 11, 2026.",
  alternates: { canonical: GET_INVOLVED_PATH },
};

export default function GetInvolved() {
  return (
    <>
    <ExtensionBanner />
    <div className="relative isolate text-tn-ink">
      <SpaceBackdrop />
      <Sky drifters={false} />
      <Nav />
      <MlhBadge />
      <main>
        <Hero />
        <Roles />
        <MoreRoles />
      </main>
      <SiteFooter />
    </div>
    </>
  );
}
