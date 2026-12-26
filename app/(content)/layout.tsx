import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { buttonVariants } from "@/components/ui/button";

/**
 * Layout for static content pages (no auth needed)
 * Pages: /welcome, /spelling-tutor, /for-parents, /for-teachers, /how-it-works,
 * /typing-practice-for-dyslexic-students, /orton-gillingham-spelling-practice,
 * /free-dyslexia-tool-for-schools, /privacy, /terms
 */
export default function ContentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader>
        <Link href="/" className={buttonVariants()}>
          <span className="max-sm:hidden">Start practice</span>
          <span className="sm:hidden">Practice</span>
        </Link>
      </SiteHeader>
      {children}
    </>
  );
}
