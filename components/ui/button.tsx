import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Forced-colours mode drops backgrounds and shadows, so every variant keeps a
// real border to stay visible as a button there.
const buttonVariants = cva(
  "inline-flex max-w-full items-center justify-center gap-2 border text-center disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // One per screen: the thing to do next
        action:
          "keycap border-action-edge bg-action text-action-foreground [--key-edge:var(--action-edge)] hover:brightness-105",
        key: "keycap border-input bg-card text-foreground [--key-edge:var(--input)] hover:bg-muted",
        ghost:
          "border-transparent text-foreground hover:bg-muted hover:border-border",
      },
      size: {
        default: "min-h-11 rounded-xl px-4 py-2 font-semibold",
        lg: "min-h-14 rounded-2xl px-8 py-3 text-lg font-bold",
        icon: "size-11 rounded-xl shrink-0",
      },
    },
    defaultVariants: {
      variant: "key",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
