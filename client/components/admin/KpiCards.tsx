"use client";

import { motion } from "motion/react";
import { Code2, Gavel, GraduationCap, HeartHandshake, TrendingUp, Users } from "lucide-react";
import type { ApplicationRole } from "@/lib/application/applicationTypes";
import type { DashboardStats } from "@/lib/data/dashboardStats";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  accent?: boolean;
};

function StatCard({ label, value, sub, icon, iconBg, iconColor, accent }: StatCardProps) {
  return (
    <div
      className={cn(
        "h-full min-w-0 flex-1 rounded-xl p-5",
        accent ? "border-transparent bg-admin-navy text-white" : "border border-border bg-white text-foreground"
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div
          className="flex shrink-0 items-center justify-center rounded-lg"
          style={{ width: 36, height: 36, background: accent ? "rgba(255,255,255,0.08)" : iconBg }}
        >
          <span style={{ color: accent ? "#ffffff" : iconColor, display: "flex" }}>{icon}</span>
        </div>
      </div>
      <p className={cn("mb-1 text-3xl font-bold leading-none", accent ? "text-white" : "text-foreground")}>{value}</p>
      <p className={cn("mb-1 text-sm font-medium", accent ? "text-white/80" : "text-muted-foreground")}>{label}</p>
      {sub && <p className={cn("text-xs", accent ? "text-white/60" : "text-muted-foreground")}>{sub}</p>}
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{children}</p>;
}

function Divider() {
  return <div className="my-6 h-px w-full bg-border" />;
}

const ROLE_CARD: Record<ApplicationRole, { plural: string; icon: React.ReactNode; iconBg: string; iconColor: string }> = {
  hacker: { plural: "Hackers", icon: <Code2 size={17} />, iconBg: "#eff6ff", iconColor: "#2563eb" },
  mentor: { plural: "Mentors", icon: <GraduationCap size={17} />, iconBg: "#f5f3ff", iconColor: "#7c3aed" },
  volunteer: { plural: "Volunteers", icon: <HeartHandshake size={17} />, iconBg: "#fff7ed", iconColor: "#c2410c" },
  judge: { plural: "Judges", icon: <Gavel size={17} />, iconBg: "#fdf2f8", iconColor: "#be185d" },
};

const formatCount = (count: number) => new Intl.NumberFormat("en-CA").format(count);
const formatPercent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "—");

function Appear({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 + index * 0.05 }}
      className="flex-1"
    >
      {children}
    </motion.div>
  );
}

export function KpiCards({ stats }: { stats: DashboardStats }) {
  return (
    <div>
      <SectionHeading>Submitted Applications</SectionHeading>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Appear index={0}>
          <StatCard
            label="Total Applications"
            value={formatCount(stats.totalSubmitted)}
            icon={<Users size={17} />}
            iconBg="#eef1f6"
            iconColor="var(--color-admin-navy)"
            accent
          />
        </Appear>
        {stats.roles.map((role, i) => {
          const card = ROLE_CARD[role.role];
          return (
            <Appear key={role.role} index={i + 1}>
              <StatCard
                label={card.plural}
                value={formatCount(role.submitted)}
                sub={`${formatPercent(role.submitted, stats.totalSubmitted)} of all applications`}
                icon={card.icon}
                iconBg={card.iconBg}
                iconColor={card.iconColor}
              />
            </Appear>
          );
        })}
      </div>

      <Divider />

      <SectionHeading>Decisions</SectionHeading>
      {stats.decisionsEnabled ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Appear index={0}>
            <StatCard
              label="Overall Acceptance Rate"
              value={formatPercent(stats.totalAccepted, stats.totalSubmitted)}
              sub={`${formatCount(stats.totalAccepted)} accepted`}
              icon={<TrendingUp size={17} />}
              iconBg="#f0fdf4"
              iconColor="#16a34a"
            />
          </Appear>
          {stats.roles.map((role, i) => {
            const card = ROLE_CARD[role.role];
            const { accepted, waitlisted, rejected, pending } = role.byStatus;
            return (
              <Appear key={role.role} index={i + 1}>
                <StatCard
                  label={`Accepted ${card.plural}`}
                  value={formatCount(accepted)}
                  sub={`${formatCount(waitlisted)} waitlisted · ${formatCount(rejected)} rejected · ${formatCount(pending)} pending`}
                  icon={card.icon}
                  iconBg={card.iconBg}
                  iconColor={card.iconColor}
                />
              </Appear>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border px-5 py-4 text-sm text-muted-foreground">
          Decision counts appear once the status migration is applied. Until then every application is pending.
        </p>
      )}
    </div>
  );
}

export default KpiCards;
