import { cn } from "@/lib/utils";

/** Choices on the left, Start on the right. In one column, Start stays pinned
 * below the choices, always in reach. */
export function SetupLayout({
  children,
  start,
  isStartPinned = true,
  aside,
}: {
  children: React.ReactNode;
  start: React.ReactNode;
  isStartPinned?: boolean;
  aside?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 @min-[52rem]:grid-cols-[minmax(0,1fr)_20rem] @min-[52rem]:grid-rows-[auto_1fr]">
      <div className="space-y-6 @max-[52rem]:[&_:is(label,input,button)]:scroll-mb-[7.5rem] @min-[52rem]:contents">
        <div className="divide-y rounded-2xl border bg-card px-5 @min-[52rem]:row-span-2 sm:px-8 [&>*]:py-7">
          {children}
        </div>
        <div
          data-tour="start-button"
          className={cn(
            "z-10 rounded-2xl border bg-card p-3 @min-[52rem]:p-5",
            isStartPinned &&
              "@max-[52rem]:tall:sticky @max-[52rem]:tall:bottom-3",
          )}
        >
          {start}
        </div>
      </div>
      {aside && <div className="space-y-6">{aside}</div>}
    </div>
  );
}
