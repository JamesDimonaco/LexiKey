"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type Choice<T extends string | number> = {
  value: T
  label: string
  description?: string
  badge?: string
  disabled?: boolean
  /** Styles just the label, e.g. a font name set in its own font */
  labelStyle?: React.CSSProperties
}

/**
 * Pick one. Native radios in a fieldset, so arrow keys, the single tab stop and
 * screen-reader announcements all come from the browser.
 */
export function ChoiceGroup<T extends string | number>({
  legend,
  description,
  choices,
  value,
  onChange,
  className,
  isSection = false,
}: {
  legend: string
  description?: string
  choices: Choice<T>[]
  value: T
  onChange: (value: T) => void
  /** Grid columns for the options. Use container sizes (@md:), not screen sizes
   * (md:): they are in rem, so big text gets fewer columns. */
  className?: string
  /** The group is a section of its own, so its name is a heading */
  isSection?: boolean
}) {
  const id = React.useId()

  return (
    <fieldset
      className="@container min-w-0"
      aria-describedby={description ? `${id}-description` : undefined}
    >
      <legend className="font-semibold">
        {isSection ? <h2 className="text-xl font-bold">{legend}</h2> : legend}
      </legend>
      {description && (
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      <div className={cn("mt-2.5 grid grid-cols-1 gap-2.5", className)}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={cn(
              "flex min-h-12 items-start gap-2.5 rounded-xl border-2 border-border bg-card px-3 py-2.5 has-checked:border-primary has-checked:bg-primary-soft forced-colors:has-checked:border-[Highlight] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              choice.disabled ? "text-muted-foreground" : "hover:border-input"
            )}
          >
            <input
              type="radio"
              name={id}
              checked={choice.value === value}
              disabled={choice.disabled}
              onChange={() => onChange(choice.value)}
              // The browser only brings the small circle into view, not its card
              onFocus={(e) => {
                if (e.target.matches(":focus-visible"))
                  e.target.closest("label")?.scrollIntoView({ block: "nearest" });
              }}
              // Without this the name would swallow the description too
              aria-labelledby={`${id}-${choice.value}-label`}
              aria-describedby={
                choice.description ? `${id}-${choice.value}` : undefined
              }
              // The ring is on the whole card instead
              className="mt-[calc(0.8em-var(--spacing)*2.5)] size-5 shrink-0 appearance-none rounded-full border-2 border-input bg-card outline-none checked:border-[0.4rem] checked:border-primary disabled:border-dashed"
            />
            <span className="min-w-0">
              <span
                id={`${id}-${choice.value}-label`}
                className="flex flex-wrap items-center gap-x-2"
              >
                <span className="min-w-0 font-semibold" style={choice.labelStyle}>
                  {choice.label}
                </span>
                {choice.badge && (
                  <span className="min-w-0 rounded-md bg-muted px-2 text-[min(0.875rem,6cqi)]">
                    {choice.badge}
                  </span>
                )}
              </span>
              {choice.description && (
                <span
                  id={`${id}-${choice.value}`}
                  className="block text-sm text-muted-foreground"
                >
                  {choice.description}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
