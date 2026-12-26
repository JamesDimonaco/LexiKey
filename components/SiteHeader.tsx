import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * The bar across the top of every page. Pages pass their own links, and must
 * have a <main id="main" tabIndex={-1}> for the skip link to land on.
 *
 * It scrolls away on purpose: a fixed bar covers the focused control when you
 * tab backwards, and eats half a phone screen at large text sizes.
 */
export function SiteHeader({ children }: { children: React.ReactNode }) {
  return (
    <header className="border-b bg-card">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:border-2 focus:border-input focus:bg-card focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 rounded-lg text-xl font-bold"
        >
          <span
            aria-hidden="true"
            className="keycap grid size-8 place-items-center rounded-lg border border-transparent bg-action leading-none text-action-foreground [--key-edge:var(--action-edge)]"
          >
            L
          </span>
          LexiKey
        </Link>
        {/* Same height with or without buttons, so nothing jumps */}
        <div
          data-header-links
          className="flex flex-wrap items-center gap-1 sm:gap-2"
        >
          {children}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
