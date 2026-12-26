import Link from "next/link";

const RESOURCES = [
  { href: "/welcome", label: "About LexiKey" },
  { href: "/for-parents", label: "For Parents" },
  { href: "/spelling-tutor", label: "Spelling Tutors" },
  { href: "/for-teachers", label: "For Teachers" },
  { href: "/placement-test", label: "Placement Test" },
  { href: "/how-it-works", label: "How It Works" },
];

const LEGAL = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t bg-card">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[2fr_2fr_1fr]">
          <div className="max-w-sm">
            <p className="text-lg font-bold">LexiKey</p>
            <p className="mt-1 text-muted-foreground">
              Free spelling practice through typing. Helping kids learn to spell through repetition.
            </p>
          </div>
          <FooterLinks title="Resources" links={RESOURCES} className="sm:grid-cols-2" />
          <FooterLinks title="Legal" links={LEGAL} />
        </div>

        <div className="mt-8 border-t pt-6 text-sm text-muted-foreground">
          <p>
            LexiKey is an educational tool. Results may vary. Not a substitute for professional educational or therapeutic services.
          </p>
          <p className="mt-2">
            © {new Date().getFullYear()} LexiKey. All rights reserved. Made for learners everywhere.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterLinks({
  title,
  links,
  className = "",
}: {
  title: string;
  links: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <nav aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <ul className={`mt-1 grid gap-x-6 ${className}`}>
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="inline-block py-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
