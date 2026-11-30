import { RoleApplyLink } from "@/components/get-involved/deadline";
import { DrawnPlanet, caps, wrap } from "@/components/landing/shared";
import { heading } from "@/components/portal/ui";
import { ROLES, ROLE_ACCENT, type Role } from "@/lib/roles";

// The three role cards (Figma 238:505), side by side on wide screens: what the role is, when it
// happens, what you would do and who we are looking for, each with its own Apply button.

function Detail({ label, accent, children }: { label: string; accent: string; children: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className={`${caps} text-[13px] ${accent}`}>{label}</dt>
      <dd className="leading-[1.4] text-tn-muted">{children}</dd>
    </div>
  );
}

function RoleCard({ role }: { role: Role }) {
  const { border, text } = ROLE_ACCENT[role.id];
  return (
    <li className={`scroll-in flex flex-col items-start gap-4 rounded-[28px] border-[1.5px] bg-tn-surface p-6 backdrop-blur-[10px] sm:p-7 ${border}`}>
      <DrawnPlanet kind={role.planet} className="w-[72px]" />
      <h2 className={`${heading} text-[clamp(2.25rem,1.5rem+1.4vw,2.75rem)] leading-[1.15]`}>{role.name}</h2>
      <p className="text-lg leading-[1.4]">{role.summary}</p>
      <hr className="w-full border-tn-line" />
      <dl className="flex flex-col gap-4">
        <Detail label="When" accent={text}>
          {role.when}
        </Detail>
        <Detail label="You’ll do" accent={text}>
          {role.tasks}
        </Detail>
        <Detail label="We look for" accent={text}>
          {role.lookingFor}
        </Detail>
      </dl>
      {/* The buttons line up along the bottom, whatever the cards' lengths. */}
      <div className="mt-auto pt-4">
        <RoleApplyLink role={role} />
      </div>
    </li>
  );
}

export function Roles() {
  return (
    <section aria-label="Roles" className={`${wrap} pt-2 pb-16 lg:pb-[72px]`}>
      <ul className="grid gap-6 lg:grid-cols-3">
        {ROLES.map((role) => (
          <RoleCard key={role.id} role={role} />
        ))}
      </ul>
    </section>
  );
}
