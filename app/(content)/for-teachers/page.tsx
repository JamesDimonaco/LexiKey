import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { TeacherSignup } from "@/components/TeacherSignup";

export default function ForTeachers() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-10 outline-none sm:px-6 sm:py-16">
      <div className="mx-auto max-w-[34rem]">
          <h1 className="mb-6 text-4xl font-bold leading-tight text-balance">
            Spelling Intervention Tool for Classrooms
          </h1>

          <p className="mb-10 text-xl">
            LexiKey reinforces spelling through structured typing practice.
            Built on Orton-Gillingham principles for students who need extra support.
          </p>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Orton-Gillingham Approach
            </h2>
            <ul className="list-disc space-y-3 pl-6 marker:text-input">
              <li>Words organized by phonics patterns, not just difficulty</li>
              <li>Multi-sensory: visual, auditory, and kinesthetic learning</li>
              <li>Systematic progression through spelling rules</li>
              <li>Repetition until patterns become automatic</li>
            </ul>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Accessibility Built In
            </h2>
            <ul className="list-disc space-y-3 pl-6 marker:text-input">
              <li>Adjustable font sizes and letter spacing</li>
              <li>High contrast and dark mode options</li>
              <li>Text-to-speech for auditory reinforcement</li>
              <li>No timer in practice - students work at their own pace</li>
            </ul>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Progress Tracking
            </h2>
            <ul className="list-disc space-y-3 pl-6 marker:text-input">
              <li>Automatic identification of struggle words</li>
              <li>Words students hesitate on get added to review</li>
              <li>Track accuracy by phonics group</li>
              <li>See which spelling patterns need more practice</li>
            </ul>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">
              Free for Individual Use
            </h2>
            <p className="mb-4">
              Students can start practicing immediately. Create a free account to
              save progress. School licenses are not built yet — classroom
              management and IEP reporting are what I am working towards.
            </p>
            <TeacherSignup source="for-teachers" />
          </section>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/"
              className={buttonVariants({ variant: "action", size: "lg" })}
            >
              Try It Free
            </Link>
            <Link
              href="/placement-test"
              className={buttonVariants({ variant: "key", size: "lg" })}
            >
              View Placement Test
            </Link>
          </div>
      </div>
    </main>
  );
}
