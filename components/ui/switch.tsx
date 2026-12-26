"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"

/** On or off, with its name and what it does. The whole text is the label. */
export function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const id = React.useId()

  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer font-semibold">
          {label}
        </label>
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-describedby={`${id}-description`}
        // The before: area takes the tap target past 44px without a huge switch
        className="relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-input bg-card px-0.5 before:absolute before:-inset-3 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
      >
        <SwitchPrimitive.Thumb className="pointer-events-none block size-4.5 rounded-full border border-transparent bg-input transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-card" />
      </SwitchPrimitive.Root>
    </div>
  )
}
