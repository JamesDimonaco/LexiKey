import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function HowItWorks() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-10 outline-none sm:px-6 sm:py-16">
      <article className="@container mx-auto max-w-[34rem]">
          <h1 className="mb-6 text-4xl font-bold leading-tight text-balance">
            How LexiKey Works
          </h1>

          <p className="mb-10 text-xl">
            LexiKey teaches spelling through typing using evidence-based methods
            that help words stick in long-term memory.
          </p>

          {/* The Problem */}
          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Why Traditional Spelling Practice Doesn&apos;t Work
            </h2>
            <p className="mb-4">
              Most spelling practice asks kids to memorize words through repetition
              alone—write it 10 times, take a test on Friday, forget it by Monday.
              This approach fails because it doesn&apos;t engage multiple learning pathways.
            </p>
            <p>
              For struggling spellers and dyslexic learners, this is especially
              frustrating. The words simply don&apos;t stick, no matter how many times
              they write them.
            </p>
          </section>

          {/* The Solution */}
          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Multi-Sensory Learning Through Typing
            </h2>
            <p className="mb-4">
              LexiKey uses a multi-sensory approach based on the Orton-Gillingham
              method—the gold standard for teaching reading and spelling to
              dyslexic learners for over 80 years.
            </p>
            <div className="mb-4 rounded-2xl border bg-card p-6">
              <h3 className="mb-3 text-lg font-bold">
                Three Pathways Working Together
              </h3>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span className="min-w-14 shrink-0 font-bold text-primary">See</span>
                  <span>The word appears on screen, engaging visual memory</span>
                </li>
                <li className="flex gap-3">
                  <span className="min-w-14 shrink-0 font-bold text-primary">Hear</span>
                  <span>Text-to-speech reads the word aloud, engaging auditory memory</span>
                </li>
                <li className="flex gap-3">
                  <span className="min-w-14 shrink-0 font-bold text-primary">Type</span>
                  <span>Fingers learn the pattern, building muscle memory</span>
                </li>
              </ul>
            </div>
            <p>
              When you type a word, your fingers learn the sequence of letters as
              a motor pattern. This is the same way musicians learn scales or
              athletes learn movements—through repetition until it becomes automatic.
            </p>
          </section>

          {/* Phonics-Based */}
          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Organized by Phonics Patterns
            </h2>
            <p className="mb-4">
              Words in LexiKey aren&apos;t random—they&apos;re grouped by spelling patterns.
              This helps learners recognize rules that apply to many words, not just
              memorize individual words.
            </p>
            <div className="grid grid-cols-1 @md:grid-cols-2 gap-4 mb-4">
              <div className="border-l-4 border-primary py-1 pl-4">
                <h3 className="mb-1 font-bold">CVC Words</h3>
                <p className="text-muted-foreground">
                  cat, bat, sit, hop
                </p>
              </div>
              <div className="border-l-4 border-primary py-1 pl-4">
                <h3 className="mb-1 font-bold">Silent-E</h3>
                <p className="text-muted-foreground">
                  make, bike, hope, cute
                </p>
              </div>
              <div className="border-l-4 border-primary py-1 pl-4">
                <h3 className="mb-1 font-bold">Digraphs</h3>
                <p className="text-muted-foreground">
                  ship, chat, thin, when
                </p>
              </div>
              <div className="border-l-4 border-primary py-1 pl-4">
                <h3 className="mb-1 font-bold">Blends</h3>
                <p className="text-muted-foreground">
                  stop, trip, blend, crisp
                </p>
              </div>
            </div>
            <p>
              Once a learner masters the silent-e pattern with &quot;make,&quot; they can
              apply the same rule to hundreds of other words.
            </p>
          </section>

          {/* The Bucket System */}
          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Adaptive Review System
            </h2>
            <p className="mb-4">
              LexiKey watches how you type each word. If you hesitate, backspace
              multiple times, or make errors, that word gets flagged for extra
              practice.
            </p>
            <div className="mb-4 rounded-2xl border-2 border-review bg-review-soft p-6 text-review">
              <h3 className="mb-1 text-lg font-bold">
                How Words Graduate
              </h3>
              <p>
                Struggle words stay in your review queue until you type them
                correctly three times in a row. This ensures the pattern is truly
                learned before moving on.
              </p>
            </div>
          </section>

          {/* No Pressure */}
          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Learning Without Pressure
            </h2>
            <p className="mb-4">
              Practice has no timers counting down. No leaderboards. No penalty for
              taking your time. Research shows that stress and anxiety impair
              learning, especially for struggling readers.
            </p>
            <p>
              LexiKey is designed to be calm and focused. Practice at your own
              pace, take breaks when needed, and build confidence one word at a time.
            </p>
          </section>

          {/* Accessibility */}
          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Built for Accessibility
            </h2>
            <p className="mb-4">
              Every learner is different. LexiKey includes options to customize
              the experience:
            </p>
            <ul className="list-disc space-y-2 pl-6 marker:text-input">
              <li>Adjustable font sizes and letter spacing</li>
              <li>High contrast and dark mode options</li>
              <li>Text-to-speech at adjustable speeds</li>
              <li>Dictation mode (hear the word, type it without seeing it)</li>
              <li>No flashing or distracting animations</li>
            </ul>
          </section>

          {/* CTA */}
          <section className="rounded-2xl border bg-card p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-bold">
              Ready to Try It?
            </h2>
            <p className="mb-6">
              LexiKey is free to use. No account required to start practicing.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/"
                className={buttonVariants({ variant: "action", size: "lg" })}
              >
                Start Practicing
              </Link>
              <Link
                href="/placement-test"
                className={buttonVariants({ variant: "key", size: "lg" })}
              >
                Take Placement Test
              </Link>
            </div>
          </section>
      </article>
    </main>
  );
}
