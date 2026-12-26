import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PracticeWord, fitWord } from "@/app/practice/PracticeWord";
import { Ear, Keyboard, Repeat } from "lucide-react";
import { TeacherSignup } from "@/components/TeacherSignup";

/**
 * Marketing landing page.
 *
 * `/` is the app — returning users land straight in the typing box, which is
 * what they want and what the analytics say they use. This is where anyone who
 * has never heard of LexiKey should arrive instead: campaign links, Product
 * Hunt, and search.
 *
 * Deliberately a server component. `/` renders a loading state until Convex and
 * Clerk resolve, so a crawler sees nothing there; this page has no auth gate,
 * so its content is in the HTML of the response. (ClerkProvider makes every
 * route render on demand rather than at build time — that changes nothing for
 * a crawler, which gets the full markup either way.)
 */
export default function Welcome() {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-12 sm:px-6 sm:pt-20">
        <h1 className="mb-5 max-w-3xl text-4xl font-bold leading-tight text-balance sm:text-5xl">
          Typing practice that teaches spelling, not speed
        </h1>
        <p className="mb-8 max-w-[34rem] text-xl">
          Most typing apps drill random words and time you. LexiKey groups words
          by the spelling rule behind them, so the practice actually transfers
          to writing. Free, and you don&apos;t need an account.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/"
            className={buttonVariants({ variant: "action", size: "lg" })}
          >
            Start typing
          </Link>
          <Link
            href="/placement-test"
            className={buttonVariants({ variant: "key", size: "lg" })}
          >
            Find my level
          </Link>
        </div>
      </section>

      <TypingDemo />

      <section className="@container mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <h2 className="mb-8 text-3xl font-bold leading-tight">
          What makes it different
        </h2>
        <div className="grid gap-6 @2xl:grid-cols-3">
          <Feature
            icon={<Keyboard className="h-6 w-6" aria-hidden="true" />}
            title="Words grouped by rule"
            body="1,114 words sorted into 108 phonics groups. A session teaches one pattern, so learning &ldquo;shine&rdquo; helps you spell &ldquo;stripe&rdquo;."
          />
          <Feature
            icon={<Ear className="h-6 w-6" aria-hidden="true" />}
            title="See it or hear it"
            body="Type the word on screen, or switch to listening and type what you hear. They are scored separately, because they are different skills."
          />
          <Feature
            icon={<Repeat className="h-6 w-6" aria-hidden="true" />}
            title="Misses come back"
            body="Hesitate on a word and it returns in later sessions until you get it right three times running. Then it retires."
          />
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h2 className="mb-5 text-3xl font-bold leading-tight">
            No timer. No leaderboard.
          </h2>
          <p className="mb-4 max-w-[34rem] text-lg">
            Every other typing app is a race, which is fine if you are already
            fast. Put a countdown in front of the person who is slowest in the
            room and you rebuild the thing that made them hate spelling in the
            first place.
          </p>
          <p className="max-w-[34rem] text-lg">
            Practice is never timed and nobody is ranked. You can change the
            font, the size and the letter spacing, turn the voice on, and work
            at whatever pace suits you.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <h2 className="mb-5 text-3xl font-bold leading-tight">
          Built for dyslexic learners
        </h2>
        <p className="mb-4 max-w-[34rem] text-lg">
          The word groups follow the{" "}
          <Link
            href="/how-it-works"
            className="link"
          >
            Orton-Gillingham
          </Link>{" "}
          approach, which specialists have used to teach spelling to dyslexic
          students for eighty years. Typing adds the part that is hard to do on
          paper: your fingers learn the pattern while your eyes and ears work on
          the same word.
        </p>
        <p className="max-w-[34rem] text-lg">
          I built it because I am dyslexic and nothing else worked on me.
          Writing a word out ten times never stuck. Typing the same words for
          years, by accident, did.
        </p>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h2 className="mb-4 text-3xl font-bold leading-tight">
            Teaching a class?
          </h2>
          <p className="mb-6 max-w-[34rem] text-lg">
            The free tier is the whole tool — try it on one student before you
            trust it with thirty. Classroom management and progress reports are
            what I am building next. See{" "}
            <Link
              href="/for-teachers"
              className="link"
            >
              the teacher page
            </Link>{" "}
            for what it tracks today.
          </p>
          <TeacherSignup source="welcome" />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="mb-4 text-3xl font-bold leading-tight text-balance">
          Pick a spelling rule and type a few words
        </h2>
        <p className="mb-8 text-lg">
          Takes about two minutes. Nothing to sign up for.
        </p>
        <Link
          href="/"
          className={buttonVariants({ variant: "action", size: "lg" })}
        >
          Start typing
        </Link>
      </section>
    </main>
  );
}

/**
 * A still of the practice screen mid-word: the letters you have typed are
 * filled in, the rest stay as a guide. Drawn rather than screenshotted so it
 * stays sharp and costs no page weight — replace it with the demo recording
 * once that exists.
 */
function TypingDemo() {
  return (
    <section
      aria-label="What a practice session looks like"
      className="mx-auto max-w-4xl px-4 sm:px-6"
    >
      <div className="rounded-2xl border-2 bg-card p-6 sm:p-10">
        <p className="font-bold text-primary">
          Magic E
        </p>
        <p className="mb-6 text-muted-foreground">
          Word 4 of 10 &middot; rate, bite, hope, shine
        </p>

        <p className="@container my-5 font-bold">
          <span className="sr-only">shine</span>
          <span style={{ fontSize: fitWord("3.75rem", 5) }}>
            <PracticeWord text="shine" typed="shi" showMarker />
          </span>
        </p>

        <p>
          The lamp will <span className="font-semibold">shine</span> all night.
        </p>
      </div>
    </section>
  );
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div>
      <span className="mb-3 block text-primary">
        {icon}
      </span>
      <h3 className="mb-1 text-lg font-bold">{title}</h3>
      <p className="max-w-prose">{body}</p>
    </div>
  );
}
