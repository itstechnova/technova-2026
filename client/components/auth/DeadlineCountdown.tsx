'use client'

import { useEffect, useState } from 'react'
import { useHackerDeadline } from '@/components/application/useHackerDeadline'
import {
  APPLICATIONS_ORIGINAL_CLOSE_AT,
  ROLE_APPLICATIONS_CLOSE_AT,
  ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  ROLE_APPLICATIONS_CLOSE_TIME_LABEL,
  hackerDeadline,
  type HackerDeadline,
} from '@/lib/application/config'

// The later deadline, for mentors, volunteers and judges. Hackers' comes from useHackerDeadline: the
// first one until it passes, then the extended one.
const ROLE_DEADLINE: HackerDeadline = {
  closeAt: ROLE_APPLICATIONS_CLOSE_AT,
  dateLabel: ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  dayLabel: ROLE_APPLICATIONS_CLOSE_DATE_LABEL.replace(/, \d{4}$/, ''),
  timeLabel: ROLE_APPLICATIONS_CLOSE_TIME_LABEL,
  extended: false,
}

const SUBJECTS = { hacker: 'Hacker applications', roles: 'Applications' }

export type DeadlineKind = keyof typeof SUBJECTS

const pad = (n: number) => String(n).padStart(2, '0')

const caps = 'font-semibold uppercase leading-none tracking-[0.12em]'

/**
 * The yellow "Hacker applications close" card (Figma frame 142:655) with a mission-clock countdown to the
 * deadline ("T– 11 : 23 : 04 : 12") in place of the design's days-left badge.
 * The clock runs on the visitor's clock, so the server (and the first paint) shows dashes for the
 * digits. Once the deadline passes the card says so and the clock goes.
 *
 * Hackers' deadline was extended. The card counts down to the first one until it arrives, then
 * rolls over to the extended one: an "Extended" tag, the new day with the old one struck through
 * beside it, and the clock running to the new deadline. Which of the two applies is only known on
 * the visitor's clock, so the date stays hidden (its space kept) until that is read.
 *
 * `kind="roles"` counts down to the mentor, volunteer and judge deadline instead; `subject` names
 * what closes ("Mentor applications").
 */
export function DeadlineCountdown({
  className = '',
  kind = 'hacker',
  subject = SUBJECTS[kind],
}: {
  className?: string
  kind?: DeadlineKind
  subject?: string
}) {
  const hackers = useHackerDeadline()
  // Before the visitor's clock is read the first hacker deadline stands in, hidden, to hold the space.
  const ready = kind === 'roles' || hackers !== null
  const deadline = kind === 'roles' ? ROLE_DEADLINE : (hackers ?? hackerDeadline(APPLICATIONS_ORIGINAL_CLOSE_AT))
  const { closeAt, dateLabel, dayLabel, timeLabel, extended, weekdayLabel, previousDayLabel } = deadline
  // "Dec 4, 2026": the year goes on the small line.
  const yearLabel = dateLabel.split(', ')[1] ?? ''
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    const tick = () => setRemaining(closeAt.getTime() - Date.now())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [closeAt])

  // The first hacker deadline running out is the rollover, not the close.
  const last = kind === 'roles' || extended
  const closed = ready && last && remaining !== null && remaining <= 0
  const seconds = remaining === null ? null : Math.max(0, Math.floor(remaining / 1000))
  const days = seconds === null ? null : Math.floor(seconds / 86400)
  const digits = (n: number | null) => (n === null ? '--' : pad(n))
  const units = [
    { label: 'Days', value: digits(days) },
    { label: 'Hrs', value: digits(seconds && Math.floor((seconds % 86400) / 3600)) },
    { label: 'Min', value: digits(seconds && Math.floor((seconds % 3600) / 60)) },
    { label: 'Sec', value: digits(seconds && seconds % 60) },
  ]
  // Read out once, in days: the ticking digits are hidden from screen readers.
  const closes = extended ? 'have been extended and close' : 'close'
  const spoken = !ready
    ? `${subject} are open.`
    : closed
      ? `${subject} closed on ${dateLabel}.`
      : days === null || days > 0
        ? `${subject} ${closes} ${days === null ? '' : `in ${days} ${days === 1 ? 'day' : 'days'}, `}on ${dateLabel} at ${timeLabel}.`
        : `${subject} ${closes} today at ${timeLabel}.`

  return (
    <div className={className}>
      <div className="inline-flex max-w-full flex-col items-start gap-1 rounded-xl bg-tn-yellow pt-5 pr-7 pb-[18px] pl-6 text-tn-bg shadow-[0_0_40px_rgb(252_245_184_/_0.4)]">
        <p className="sr-only">{spoken}</p>
        <div aria-hidden className="contents">
          <div className="flex items-center justify-between gap-4 self-stretch">
            <p className={`${caps} text-[13px]`}>{closed ? `${subject} closed` : `${subject} close`}</p>
            {extended && !closed && (
              <span className={`${caps} rounded bg-tn-bg px-2 pt-1.5 pb-1 text-[11px] font-bold! text-tn-yellow`}>
                Extended
              </span>
            )}
          </div>
          <div className={`flex flex-col items-start gap-1 ${ready ? '' : 'invisible'}`}>
            <p className="flex items-baseline gap-3.5">
              <span className="font-[family-name:var(--font-righteous)] text-[clamp(2.5rem,3.9vw,3.5rem)] leading-[1.25]">
                {dayLabel}
              </span>
              {extended && !closed && previousDayLabel && (
                <s className="text-xl font-semibold text-tn-bg/65">{previousDayLabel}</s>
              )}
            </p>
            <p className="text-[17px] leading-none font-semibold tracking-[0.04em]">
              {weekdayLabel ? `${weekdayLabel} · ` : ''}
              {yearLabel} · {timeLabel}
            </p>
          </div>

          {!closed && (
            <div className="mt-4 flex items-start gap-[0.3em] self-stretch border-t border-tn-bg/20 pt-4 font-mono text-[clamp(1.5rem,2.4vw,2rem)] leading-none font-semibold tabular-nums">
              <span className="opacity-60">T–</span>
              {units.map(({ label, value }, i) => (
                <span key={label} className="flex items-start gap-[0.3em]">
                  {i > 0 && <span className="opacity-40">:</span>}
                  <span className="flex flex-col items-center gap-1.5">
                    {value}
                    <span className={`${caps} font-[family-name:var(--font-josefin)] text-[10px] opacity-70`}>{label}</span>
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
