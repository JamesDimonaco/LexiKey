import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader>{null}</SiteHeader>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-2xl px-4 py-16 outline-none sm:px-6"
      >
        <p aria-hidden="true" className="text-6xl font-bold">
          {["4", "0", "4"].map((digit, i) => (
            <span key={i} className="letter" data-tone="bad">
              {digit}
            </span>
          ))}
        </p>
        <h1 className="mt-6 text-3xl font-bold sm:text-4xl">Page not found</h1>
        <p className="mb-8 mt-2 text-lg text-muted-foreground">
          There is no page at this address. It may have moved, or the link may
          have a typo.
        </p>
        <Link href="/" className={buttonVariants({ variant: "action", size: "lg" })}>
          Go to practice
        </Link>
      </main>
    </>
  );
}
