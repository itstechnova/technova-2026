import type { CSSProperties } from "react";
import { RoleDeadline } from "@/components/get-involved/deadline";
import { DrawnPlanet, ShootingStar, art, place, wrap } from "@/components/landing/shared";
import { TwinkleStar, heading } from "@/components/portal/ui";
import { ROLE_APPLICATIONS_CLOSE_TIME_LABEL } from "@/lib/application/config";
import { ROLES, ROLE_ACCENT, type RoleId } from "@/lib/roles";

// The role guide's hero (Figma 236:464): the pitch and the deadline on the left; on the right the
// three roles as planets on their orbits round one star. The scene is placed as shares of the
// right-hand 800 x 640 of the design's 1440px frame, so it scales with the window: beside the text
// on wide screens, under it on narrow ones.

const FRAME = { w: 800, h: 640 };
const at = (x: number, y: number, w: number) => place(FRAME, x, y, w);
const order = (i: number) => ({ "--i": i }) as CSSProperties;

// The star every orbit circles, and the orbits' shared tilt.
const STAR = { x: 450, y: 300 };
const TILT = -18;

// Where each role's planet sits in the frame (it lies on its own orbit), and how it sways there
// (`.anim-float`): `sway` is the far end of the swing, as shares of the planet's box.
const ORBITS: Record<RoleId, { rx: number; ry: number; x: number; y: number; w: number; seconds: number; sway: [string, string] }> = {
  mentor: { rx: 190, ry: 66, x: 198, y: 260, w: 150, seconds: 15, sway: ["24%", "-21%"] },
  volunteer: { rx: 320, ry: 112, x: 601, y: 98, w: 120, seconds: 18, sway: ["-26%", "-12%"] },
  judge: { rx: 420, ry: 158, x: 607, y: 280, w: 170, seconds: 21, sway: ["-13%", "17%"] },
};

const STARS = [
  { x: 100, y: 470, w: 54, dur: 4.6 },
  { x: 755, y: 90, w: 42, dur: 5.4 },
  { x: 220, y: 90, w: 32, dur: 3.8 },
  { x: 610, y: 560, w: 48, dur: 5 },
  { x: 350, y: 540, w: 29, dur: 4.2 },
];

function Scene() {
  return (
    // Below `xl` the MLH badge hangs under the navigation, so the scene sits lower (and a little
    // smaller) to clear it.
    <div
      aria-hidden
      className="pointer-events-none relative -z-10 mx-auto aspect-[800/640] w-full max-w-[640px] select-none lg:absolute lg:top-0 lg:right-0 lg:w-[55.56%] lg:max-w-none lg:max-xl:top-20 lg:max-xl:w-1/2"
    >
      <svg viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} fill="none" className="absolute inset-0 size-full overflow-visible">
        <g transform={`rotate(${TILT} ${STAR.x} ${STAR.y})`}>
          {Object.values(ORBITS).map(({ rx, ry, seconds }, index) => (
            <ellipse
              key={rx}
              cx={STAR.x}
              cy={STAR.y}
              rx={rx}
              ry={ry}
              stroke="#cfc4ff"
              strokeOpacity={0.6}
              strokeWidth={1.5}
              strokeDasharray="3 7"
              strokeLinecap="round"
              className="orbit-glow"
              style={{ "--dur": `${seconds * 0.6}s`, "--delay": `${-index * 3}s` } as CSSProperties}
            />
          ))}
        </g>
      </svg>

      {/* The star at the centre: a soft glow breathing behind it. */}
      <div
        className="anim-breathe absolute aspect-square rounded-full bg-[radial-gradient(closest-side,rgb(253_244_184_/_0.55),rgb(255_208_240_/_0.22)_45%,transparent)]"
        style={{ ...at(STAR.x - 170, STAR.y - 170, 340), "--dur": "7s" } as CSSProperties}
      />
      <TwinkleStar className="absolute" dur={5.6} style={at(STAR.x - 55, STAR.y - 55, 110)} />

      {ROLES.map(({ id, name, planet }) => {
        const { x, y, w, seconds, sway } = ORBITS[id];
        const { border, text } = ROLE_ACCENT[id];
        return (
          <div
            key={id}
            className="anim-float absolute flex flex-col items-center gap-1.5 sm:gap-2"
            style={{ ...at(x, y, w), "--dur": `${seconds}s`, "--float-x": sway[0], "--float-y": sway[1] } as CSSProperties}
          >
            <DrawnPlanet kind={planet} className="w-full" />
            <span
              className={`rounded-full border-[1.5px] bg-tn-bg/70 px-2.5 pt-[5px] pb-[3px] text-xs leading-none font-semibold whitespace-nowrap sm:px-3 sm:pt-1.5 sm:pb-1 sm:text-[15px] ${border} ${text}`}
            >
              {name}
            </span>
          </div>
        );
      })}

      {/* A shooting star overhead. With reduced motion, the design's still comet instead. */}
      <ShootingStar className="absolute" style={at(60, -10, 330)} seconds={12} delay={2} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("comet")} alt="" className="absolute hidden h-auto motion-reduce:block" style={at(120, 20, 220)} />

      {STARS.map(({ x, y, w, dur }) => (
        <TwinkleStar key={x} className="absolute" dur={dur} style={at(x, y, w)} />
      ))}
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative isolate overflow-x-clip">
      <div className="relative mx-auto max-w-[1680px]">
        <div className={`${wrap} flex flex-col items-start gap-6 pt-12 pb-4 sm:pt-16 lg:min-h-[min(44.4vw,747px)] lg:max-xl:min-h-[calc(40vw+5rem)] lg:pt-[clamp(3.5rem,6.25vw,5.625rem)] lg:pb-16`}>
          <h1
            className={`${heading} title-shade rise pb-[0.08em] text-[clamp(2.75rem,7.4vw,7rem)] leading-[0.98]`}
            style={order(0)}
          >
            Not hacking?
            <br />
            Help us run it.
          </h1>

          <p className="rise max-w-[30em] lg:max-w-[46vw] text-lg leading-[1.4] text-pretty text-tn-muted sm:text-xl xl:text-[23px]" style={order(1)}>
            TechNova needs volunteers, mentors and judges of all genders who’ll help make the weekend welcoming for
            first-time hackers.
          </p>

          <div className="rise mt-2 flex flex-col gap-3 lg:mt-6" style={order(2)}>
            <RoleDeadline className="text-[clamp(1.75rem,1.2rem+2.2vw,2.75rem)] leading-[1.15]" />
            <p className="text-base leading-[1.4] sm:text-xl">
              January 22–24, 2027 · University of Waterloo, PSE · {ROLE_APPLICATIONS_CLOSE_TIME_LABEL}
            </p>
          </div>
        </div>
        <Scene />
      </div>
    </section>
  );
}
