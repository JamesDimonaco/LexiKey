import { Button } from "@/components/ui/button";

export function ChallengesBanner({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border bg-card px-5 py-4 sm:px-8">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-x-3 text-xl font-bold">
          Challenges
          <span className="rounded-md border border-marker bg-marker-fill px-2 text-sm font-semibold text-marker-foreground">
            New
          </span>
        </h2>
        <p className="text-muted-foreground">
          See how far you get, or stay ahead of the eraser.
        </p>
      </div>
      <Button onClick={onOpen}>Try a challenge</Button>
    </section>
  );
}
