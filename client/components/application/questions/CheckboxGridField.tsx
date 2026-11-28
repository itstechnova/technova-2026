import { gridCellValue, type CheckboxGridQuestion } from "@/lib/application/types";
import { controlSurface } from "@/components/portal/ui";

import { ChoiceInput } from "./ChoiceOption";
import { QuestionShell, useFieldIds } from "./QuestionShell";

export type CheckboxGridFieldProps = {
  question: CheckboxGridQuestion;
  value: string[] | undefined;
  onChange: (value: string[]) => void;
  error?: string;
  disabled?: boolean;
};

const NONE: string[] = [];

// Figma "02 · Mentor application / availability grid": time rows down the side, days across the
// top. Every cell that exists is a whole-cell label around a real checkbox, so it is a big tap
// target and is announced as "Sat Jan 23, 9-11 AM". Cells outside the event are greyed with a dash.
const cellBox = "flex h-10 items-center justify-center rounded-lg";

/** A table of checkboxes (rows × columns); cells listed in `skip` are shown as unavailable. */
export function CheckboxGridField({ question, value = NONE, onChange, error, disabled }: CheckboxGridFieldProps) {
  const ids = useFieldIds(question);
  const ticked = new Set(value);
  const skip = new Set(question.skip);

  // Answers are always emitted in grid order (column by column, then row), so the stored list
  // reads in time order: all of Friday, then Saturday, then Sunday.
  const toggle = (cell: string, checked: boolean) => {
    const next = question.columns.flatMap((column) =>
      question.rows
        .map((row) => gridCellValue(column, row))
        .filter((candidate) => (candidate === cell ? checked : ticked.has(candidate))),
    );
    onChange(next);
  };

  return (
    <QuestionShell question={question} ids={ids} error={error} group>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-separate border-spacing-x-1.5 border-spacing-y-1.5 text-[15px] leading-[1.35]">
          <thead>
            <tr>
              <th scope="col" className="w-[22%]">
                <span className="sr-only">Time</span>
              </th>
              {question.columns.map((column) => (
                <th key={column.value} scope="col" className="pb-1 text-center text-sm font-semibold text-tn-cyan">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {question.rows.map((row) => (
              <tr key={row.value}>
                <th scope="row" className="pr-2 text-left font-semibold whitespace-nowrap text-tn-ink">
                  {row.label}
                </th>
                {question.columns.map((column) => {
                  const cell = gridCellValue(column, row);
                  if (skip.has(cell)) {
                    return (
                      <td key={column.value}>
                        <span className={`${cellBox} bg-white/[0.04] text-tn-muted/60`}>
                          <span aria-hidden>–</span>
                          <span className="sr-only">
                            {column.label}, {row.label}: outside the event
                          </span>
                        </span>
                      </td>
                    );
                  }
                  return (
                    <td key={column.value}>
                      <label
                        className={`${cellBox} ${controlSurface} has-[:checked]:border-tn-cyan has-[:checked]:bg-tn-cyan/25 ${disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
                      >
                        <ChoiceInput
                          type="checkbox"
                          tone="row"
                          name={question.id}
                          value={cell}
                          aria-label={`${column.label}, ${row.label}`}
                          checked={ticked.has(cell)}
                          onChange={(event) => toggle(cell, event.target.checked)}
                          disabled={disabled}
                        />
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {question.footnote && <p className="text-sm leading-[1.45] text-tn-muted">{question.footnote}</p>}
    </QuestionShell>
  );
}
