"use client";

import { formatLevel } from "@/lib/formatLevel";
import { useQuery } from "convex/react";
import { Flame, Snowflake } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useUserProgress } from "@/hooks/useUserProgress";

/**
 * A streak the backend would reset on the next session (missed more days than
 * a freeze can cover) has already lapsed — showing it would only set up a
 * disappointing reset, so we quietly hide it instead. Uses the browser's
 * local date, matching how the backend counts days.
 */
function isStreakAlive(
  lastActiveDate: string | null,
  freezesAvailable: number,
): boolean {
  if (!lastActiveDate) return false;
  const [y, m, d] = lastActiveDate.split("-").map(Number);
  const now = new Date();
  const todayUTC = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const gap = Math.round((todayUTC - Date.UTC(y, m - 1, d)) / 86_400_000);
  return gap <= 1 || (gap === 2 && freezesAvailable > 0);
}

export function ProgressView() {
  const {
    isLoading,
    isAnonymous,
    currentUser,
    anonymousUser,
    effectiveStruggleWords,
    effectiveLevel,
  } = useUserProgress();

  const streak = useQuery(
    api.streaks.getStreak,
    !isAnonymous && currentUser?._id ? { userId: currentUser._id } : "skip",
  );
  const streakAlive =
    streak !== undefined &&
    streak !== null &&
    streak.currentStreak > 0 &&
    isStreakAlive(streak.lastActiveDate, streak.freezesAvailable);

  // Loading is true on the server too, so nothing here renders before hydration
  if (isLoading) {
    return null;
  }

  // Get stats from the appropriate source
  const totalWords = isAnonymous
    ? (anonymousUser?.totalWords ?? 0)
    : (currentUser?.stats.totalWords ?? 0);

  const totalSessions = isAnonymous
    ? (anonymousUser?.totalSessions ?? 0)
    : (currentUser?.stats.totalSessions ?? 0);

  const struggleCount = effectiveStruggleWords.length;

  // Don't show if user hasn't practiced yet
  if (totalWords === 0 && totalSessions === 0) {
    return null;
  }

  const stats = [
    { label: "Level", value: formatLevel(effectiveLevel) },
    { label: "Words typed", value: totalWords.toLocaleString() },
    { label: "Sessions", value: totalSessions },
    { label: "Tricky words left", value: struggleCount },
  ];

  return (
    <section
      aria-labelledby="progress-heading"
      className="rounded-2xl border bg-card p-5"
    >
      <h2 id="progress-heading" className="text-lg font-bold">
        Your progress
      </h2>

      {streak && streakAlive && (
        <p className="mt-2 flex items-center gap-2 font-semibold">
          <Flame className="size-5 shrink-0 text-review" aria-hidden="true" />
          {streak.currentStreak}-day streak
        </p>
      )}

      <dl className="mt-2 divide-y">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-lg font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Only once there's a streak worth protecting */}
      {streak &&
        streakAlive &&
        streak.currentStreak >= 2 &&
        streak.freezesAvailable > 0 && (
          <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
            <Snowflake className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Freeze ready. You&apos;re covered if you miss a day.
          </p>
        )}

      {isAnonymous && (
        <p className="mt-3 text-sm text-muted-foreground">
          Saved on this device only. Sign in to use it anywhere.
        </p>
      )}
    </section>
  );
}
