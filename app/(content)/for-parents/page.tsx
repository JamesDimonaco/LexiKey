import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function ForParents() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-10 outline-none sm:px-6 sm:py-16">
      <div className="mx-auto max-w-[34rem]">
          <h1 className="mb-6 text-4xl font-bold leading-tight text-balance">
            Help Your Child Learn to Spell
          </h1>

          <p className="mb-10 text-xl">
            LexiKey uses typing practice to build spelling skills through muscle memory.
            Perfect for kids who struggle with spelling, including those with dyslexia.
          </p>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Why Typing Helps Spelling
            </h2>
            <ul className="list-disc space-y-3 pl-6 marker:text-input">
              <li>Repetition builds muscle memory - fingers learn the patterns</li>
              <li>Multi-sensory learning: see it, hear it, type it</li>
              <li>No pressure - practice at your own pace</li>
              <li>Phonics-based word groups reinforce spelling rules</li>
            </ul>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Built for Struggling Spellers
            </h2>
            <ul className="list-disc space-y-3 pl-6 marker:text-input">
              <li>Words grouped by phonics patterns (silent-e, digraphs, blends)</li>
              <li>Struggling words automatically added to review</li>
              <li>Adjustable font size and letter spacing</li>
              <li>Dark mode to reduce eye strain</li>
              <li>Text-to-speech to hear words spoken aloud</li>
            </ul>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Free to Use
            </h2>
            <p className="mb-4">
              Start practicing immediately - no account required. Create a free account
              to save progress across devices.
            </p>
          </section>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/"
              className={buttonVariants({ variant: "action", size: "lg" })}
            >
              Start Practicing Free
            </Link>
            <Link
              href="/placement-test"
              className={buttonVariants({ variant: "key", size: "lg" })}
            >
              Take Placement Test
            </Link>
          </div>
      </div>
    </main>
  );
}
