import { CLOSE_LEAD, MAX_LEAD } from "@/lib/challenges";
import { cn } from "@/lib/utils";

/**
 * A pencil drawing a line, and an eraser rubbing it out from behind. The line
 * left between them is the lead. A picture only: the words beside it say the
 * same. With reduced motion it moves a whole word at a time.
 */
export function ChaseTrack({ lead }: { lead: number }) {
  const isClose = lead < CLOSE_LEAD;
  return (
    <div
      aria-hidden="true"
      className="relative h-12 [--at:var(--lead)] motion-reduce:[--at:var(--whole-lead)]"
      style={
        {
          "--lead": lead / MAX_LEAD,
          "--whole-lead": Math.ceil(lead) / MAX_LEAD,
        } as React.CSSProperties
      }
    >
      <div
        className={cn(
          "absolute bottom-0.5 left-10 w-[calc(var(--at)*(100%-var(--spacing)*22))] border-b-6 transition-[width] duration-100 ease-linear",
          isClose ? "border-dashed border-bad" : "border-primary",
        )}
      />
      <Eraser className="absolute bottom-0 left-0 h-9 w-11" />
      <svg
        viewBox="0 0 48 48"
        className="absolute bottom-0 left-[calc(var(--spacing)*10+var(--at)*(100%-var(--spacing)*22))] size-12 stroke-foreground transition-[left] duration-100 ease-linear"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M2 46 6 33 15 42Z" className="fill-card" />
        <path d="M2 46 3.6 40.5 7.5 44.4Z" className="fill-foreground" />
        <path d="M6 33 32 7 41 16 15 42Z" className="fill-action" />
        <path d="M32 7 36 3Q38 1 40 3L45 8Q47 10 45 12L41 16Z" className="fill-bad-soft" />
      </svg>
    </div>
  );
}

export function Eraser({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 36"
      aria-hidden="true"
      className={cn("stroke-foreground", className)}
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M12 5H37Q41 5 40 9L36 31Q35 34 32 34H7Q3 34 4 30L8 8Q9 5 12 5Z" className="fill-bad-soft" />
      <path d="M12 5H20L15 34H7Q3 34 4 30L8 8Q9 5 12 5Z" className="fill-primary-soft" />
      {/* Eyes, looking at the pencil */}
      <circle cx="25" cy="15" r="1.5" className="fill-foreground" />
      <circle cx="34" cy="15" r="1.5" className="fill-foreground" />
      <path d="M24 23Q28 27 32 23" fill="none" strokeLinecap="round" />
    </svg>
  );
}
