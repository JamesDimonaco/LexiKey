"use client";

import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { RATE_LIMITED } from "@/convex/teacherSignups";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/hooks/usePostHog";

type Props = {
  /** Which page the address came from, so the two can be compared */
  source: string;
};

/**
 * Email capture for teachers evaluating LexiKey.
 *
 * Nothing else on the site can reach a visitor after they leave, and a teacher
 * trying the free tier out on one student is not going to create a learner
 * account. This is the only way that person stays contactable.
 */
export function TeacherSignup({ source }: Props) {
  const join = useMutation(api.teacherSignups.join);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "done" | "error" | "busy"
  >("idle");
  // Bots fill every field they find. A human never sees this one.
  const [trap, setTrap] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;

    setStatus("sending");
    try {
      const accepted = await join({ email, website: trap });
      // The confirmation shows either way, so a bot learns nothing from the
      // UI — but a tripped honeypot must not be counted as a signup.
      setStatus("done");
      if (accepted) trackEvent("teacher_signup_completed", { source });
      // The form unmounts on success, so focus would otherwise fall to <body>
      // and a screen reader would announce nothing at all.
      requestAnimationFrame(() => statusRef.current?.focus());
    } catch (err) {
      // A full window is a wait, not a bad address. Telling someone to check
      // their email when it was fine is how you lose them.
      const message = err instanceof Error ? err.message : "";
      setStatus(message.includes(RATE_LIMITED) ? "busy" : "error");
    }
  }

  if (status === "done") {
    return (
      <p
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="rounded-xl border-2 border-good bg-good-soft p-4 text-good"
      >
        Thanks — you&apos;re on the list. You&apos;ll hear from me when the
        classroom version is ready to try, and not otherwise.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-[34rem] flex-col gap-3">
      <label
        htmlFor="teacher-email"
      >
        Leave your email and I&apos;ll tell you when classroom management and
        progress reports are ready. No newsletter.
      </label>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          id="teacher-email"
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          placeholder="you@school.sch.uk"
          autoComplete="email"
          className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-input bg-card px-4 placeholder:text-muted-foreground"
        />
        <Button
          type="submit"
          variant="action"
          disabled={status === "sending"}
          className="min-h-12 px-6"
        >
          {status === "sending" ? "Adding…" : "Keep me posted"}
        </Button>
      </div>

      <input
        type="text"
        name="website"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute w-px h-px -left-full overflow-hidden"
      />

      <p
        role="status"
        aria-live="polite"
        className={
          status === "busy"
            ? "empty:hidden"
            : "font-semibold text-bad empty:hidden"
        }
      >
        {status === "error" &&
          "That didn't go through. Check the address and try again."}
        {status === "busy" &&
          "Busy right now — nothing was saved. Try again in a minute."}
      </p>
    </form>
  );
}
