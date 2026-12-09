import type { CSSProperties } from "react";
import { SectionHeading, action, wrap } from "@/components/landing/shared";
import { CAPTION, IN_KIND_SPONSORS, type Logo, NORTH_STAR, SPONSORS, layoutSponsors } from "@/components/landing/sponsors-layout";
import { heading } from "@/components/portal/ui";

// Figma "03 · Sponsors / #sponsors": the sponsors as a night sky. The gold sponsor is the north
// star, the other paid sponsors are the stars of one constellation and the in-kind sponsors the
// stars of a second, with smaller stars and logos. From `lg` up everything is placed as a share of
// the sky's box (worked out in sponsors-layout.ts); below that the logos are stacked and in grids.
// Each logo links to the sponsor's website.

const SPONSOR_EMAIL = "sponsor@itstechnova.org";

// The official event partners, shown beside the heading. `className` sets each logo's width.
const PARTNERS: (Logo & { className: string })[] = [
  { name: "Major League Hacking", file: "mlh", url: "https://mlh.io", width: 400, height: 168, className: "w-[104px]" },
  { name: "Women in Computer Science, University of Waterloo", file: "wics", url: "https://wics.uwaterloo.ca", width: 500, height: 238, className: "w-[100px]" },
];

const SKY = layoutSponsors();
const pct = (x: number, y: number, w: number): CSSProperties => ({
  left: `${(x / SKY.width) * 100}%`,
  top: `${(y / SKY.height) * 100}%`,
  width: `${(w / SKY.width) * 100}%`,
});
const src = (file: string) => `/images/sponsors/${file}.webp`;

/* eslint-disable @next/next/no-img-element */

// The stars pulse slowly, their glow swelling and fading with them, and flicker over that
// (`.anim-star` in globals.css). Each one gets its own timing so no two keep step.
const shimmer = (index: number, glow: number) =>
  ({ "--dur": `${6.5 + (index % 4) * 1.1}s`, "--flicker": `${3.1 + (index % 5) * 0.7}s`, "--delay": `${-(index % 7) * 1.3}s`, "--glow": `${glow}px` }) as CSSProperties;

const STAR = "anim-star pointer-events-none overflow-visible select-none";
// Eight thin rays.
const RAYS = "0.0,-50.0 2.7,-6.5 21.2,-21.2 6.5,-2.7 50.0,0.0 6.5,2.7 21.2,21.2 2.7,6.5 0.0,50.0 -2.7,6.5 -21.2,21.2 -6.5,2.7 -50.0,0.0 -6.5,-2.7 -21.2,-21.2 -2.7,-6.5";
// Eight points swept into a full body: the north star's own shape.
const FLARE =
  "M0 -50Q1.7 -4.2 19.1 -19.1Q4.2 -1.7 50 0Q4.2 1.7 19.1 19.1Q1.7 4.2 0 50Q-1.7 4.2 -19.1 19.1Q-4.2 1.7 -50 0Q-4.2 -1.7 -19.1 -19.1Q-1.7 -4.2 0 -50Z";

/** A constellation star: the four-point artwork, or for a scattered few the eight-ray one. */
function Star({ index, rays, className = "", style }: { index: number; rays: boolean; className?: string; style?: CSSProperties }) {
  const look = { ...style, ...shimmer(index, rays ? 12 : 9) };
  if (rays) {
    return (
      <svg aria-hidden viewBox="-54 -54 108 108" className={`${STAR} ${className}`} style={look}>
        <polygon points={RAYS} fill="#dce7cb" />
      </svg>
    );
  }
  return <img aria-hidden src="/images/star-small.webp" alt="" className={`${STAR} ${className}`} style={look} />;
}

function NorthStar({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden viewBox="-54 -54 108 108" className={`${STAR} ${className}`} style={{ ...style, ...shimmer(2, 56) }}>
      <path d={FLARE} fill="#fbfadf" />
    </svg>
  );
}

/** A sponsor's logo, linked to their website in a new tab. */
function SponsorLogo({
  name,
  file,
  url,
  width,
  height,
  className,
  linkClassName = "block",
  kind = "sponsor",
}: Logo & { className: string; linkClassName?: string; kind?: "sponsor" | "partner" }) {
  return (
    // The data-track attributes name this logo's clicks and views in the site analytics.
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name} (opens in a new tab)`}
      data-track={name}
      data-track-category={kind}
      data-track-impression={name}
      className={`${linkClassName} transition-opacity hover:opacity-75`}
    >
      <img src={src(file)} alt={name} width={width} height={height} loading="lazy" className={className} />
    </a>
  );
}

function Constellation() {
  const { north, open } = SKY;
  return (
    <div className="scroll-in relative mt-16 hidden w-full lg:block" style={{ aspectRatio: `${SKY.width} / ${SKY.height}` }}>
      <svg aria-hidden viewBox={`0 0 ${SKY.width} ${SKY.height}`} fill="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        {SKY.lines.map(({ x1, y1, x2, y2, dashed }, index) => (
          <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#cfc4ff" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray={dashed ? "2 8" : undefined} />
        ))}
        {/* The dashed open star: the place for the next sponsor. */}
        <circle cx={open.x} cy={open.y} r="11" fill="#050026" stroke="#fdf4b8" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
      <NorthStar className="absolute" style={pct(north.star.x - north.star.size / 2, north.star.y - north.star.size / 2, north.star.size)} />
      {SKY.stars.map(({ x, y, size, rays }, index) => (
        <Star key={index} index={index} rays={rays} className="absolute" style={pct(x - size / 2, y - size / 2, size)} />
      ))}
      <ul>
        {[north.logo, ...SKY.logos].map((logo) => (
          <li key={logo.name} className="absolute" style={pct(logo.x, logo.y, logo.w)}>
            <SponsorLogo {...logo} className="h-auto w-full" />
          </li>
        ))}
      </ul>
      <p className="absolute text-xl leading-[1.4] whitespace-nowrap text-tn-muted" style={{ left: `${((open.x + CAPTION.x) / SKY.width) * 100}%`, top: `${((open.y + CAPTION.y) / SKY.height) * 100}%` }}>
        And more to come!
      </p>
    </div>
  );
}

function LogoGrid() {
  return (
    <div className="mt-10 lg:hidden">
      <div className="scroll-in flex flex-col items-center gap-3">
        <NorthStar className="size-14" />
        <SponsorLogo {...NORTH_STAR} linkClassName="flex w-full justify-center" className="h-auto max-h-16 w-auto max-w-[70%]" />
      </div>
      <ul className="mt-10 grid grid-cols-2 items-center gap-x-8 gap-y-8 sm:grid-cols-3">
        {SPONSORS.map((logo) => (
          <li key={logo.name} className="scroll-in flex justify-center">
            <SponsorLogo {...logo} linkClassName="flex w-full justify-center" className="h-auto max-h-14 w-auto max-w-full" />
          </li>
        ))}
      </ul>
      <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
        {IN_KIND_SPONSORS.map((logo) => (
          <li key={logo.name} className="scroll-in">
            <SponsorLogo {...logo} className="h-auto max-h-8 w-auto max-w-[9rem]" />
          </li>
        ))}
      </ul>
      <p className="mt-8 text-center text-lg text-tn-muted">And more to come!</p>
    </div>
  );
}

export function Sponsors() {
  return (
    <section id="sponsors" className="relative">
      <div className={`${wrap} py-20 lg:py-28`}>
        <div className="flex flex-col gap-x-12 gap-y-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading title="Our sponsors">Helping make TechNova possible.</SectionHeading>
          {/* The event's official partners sit apart from the sponsors. */}
          <div className="scroll-in flex flex-wrap items-center gap-x-5 gap-y-3 md:pb-1">
            <p className="text-sm leading-[1.4] text-tn-muted">Official event partners</p>
            {PARTNERS.map(({ className, ...partner }) => (
              <SponsorLogo key={partner.name} {...partner} kind="partner" className={`h-auto ${className}`} />
            ))}
          </div>
        </div>
        <Constellation />
        <LogoGrid />

        {/* The invitation: one line, one action that opens an email, and the address under it. */}
        <div className="scroll-in mt-16 flex flex-col items-start gap-4 border-t border-tn-line/70 pt-8">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <h3 className={`${heading} title-shade pb-[0.08em] text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-[1.2]`}>Join the constellation.</h3>
            <a href={`mailto:${SPONSOR_EMAIL}`} className={action}>
              Become a sponsor
            </a>
          </div>
          <a href={`mailto:${SPONSOR_EMAIL}`} className="text-base text-tn-muted underline decoration-from-font underline-offset-4 hover:text-tn-ink">
            {SPONSOR_EMAIL}
          </a>
        </div>
      </div>
    </section>
  );
}
