import { ContactLink } from "@/components/ContactLink";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "LexiKey Privacy Policy - How we collect, use, and protect your data",
  // The root layout declares canonical "/" and child routes inherit it, which
  // would tell Google this page is a duplicate of the homepage.
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicy() {
  return (
    <main id="main" tabIndex={-1} className="px-4 py-10 outline-none sm:px-6 sm:py-16">
      <div className="mx-auto max-w-[34rem]">
          <h1 className="mb-2 text-4xl font-bold leading-tight">
            Privacy Policy
          </h1>
          <p className="mb-6 text-muted-foreground">
            Last updated: December 26, 2026
          </p>

          <div>
            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                1. Introduction
              </h2>
              <p className="mb-4">
                LexiKey ("we," "our," or "us") is committed to protecting your
                privacy. This Privacy Policy explains how we collect, use,
                disclose, and safeguard your information when you use our
                literacy intervention application.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                2. Information We Collect
              </h2>
              <h3 className="mb-3 text-xl font-bold">
                2.1 Account Information
              </h3>
              <p className="mb-4">
                If you create an account, we collect:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>Email address</li>
                <li>Name (if provided)</li>
                <li>Authentication credentials (handled securely by Clerk)</li>
              </ul>

              <h3 className="mb-3 text-xl font-bold">
                2.2 Usage Data
              </h3>
              <p className="mb-4">
                We automatically collect information about how you use LexiKey:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>
                  Practice session data (words typed, accuracy, time spent)
                </li>
                <li>Placement test results</li>
                <li>Progress and learning statistics</li>
                <li>Settings preferences</li>
                <li>Device information and browser type</li>
              </ul>

              <h3 className="mb-3 text-xl font-bold">
                2.3 Analytics Data
              </h3>
              <p className="mb-4">
                We use PostHog analytics to understand how users interact with
                our application. This includes page views, feature usage, and
                performance metrics. This data is anonymized and aggregated.
              </p>
              <p className="mb-4">
                We also use Vercel Web Analytics, from our host, to count page
                views. It sets no cookies. It records the page address, the
                referring site, your country and city, and your device,
                operating system and browser. Visitors are counted with a code
                made from the request, discarded after 24 hours, and visits are
                not tied to your IP address.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                3. How We Use Your Information
              </h2>
              <p className="mb-4">
                We use the information we collect to:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>Provide and maintain the LexiKey service</li>
                <li>Personalize your learning experience</li>
                <li>Track your progress and adapt difficulty levels</li>
                <li>Improve our application and develop new features</li>
                <li>Analyze usage patterns to enhance user experience</li>
                <li>Communicate with you about your account or the service</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                4. Data Storage and Security
              </h2>
              <p className="mb-4">
                Your data is stored securely using:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>
                  <strong>Convex</strong> - For user progress and learning data
                </li>
                <li>
                  <strong>Clerk</strong> - For authentication and user account
                  information
                </li>
                <li>
                  <strong>PostHog</strong> - For analytics data
                </li>
                <li>
                  <strong>Vercel Web Analytics</strong> - For cookieless page
                  view counts
                </li>
                <li>
                  <strong>Local Storage</strong> - For anonymous users'
                  temporary data
                </li>
              </ul>
              <p className="mb-4">
                We implement appropriate technical and organizational measures
                to protect your personal information. However, no method of
                transmission over the Internet is 100% secure.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                5. Data Sharing
              </h2>
              <p className="mb-4">
                We do not sell, trade, or rent your personal information to
                third parties. We may share your information only:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>
                  With service providers who assist us in operating our
                  application (Convex, Clerk, PostHog, Vercel)
                </li>
                <li>When required by law or to protect our rights</li>
                <li>With your explicit consent</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                6. Your Rights
              </h2>
              <p className="mb-4">
                You have the right to:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>Access your personal data</li>
                <li>Correct inaccurate data</li>
                <li>Delete your account and associated data</li>
                <li>
                  Opt-out of PostHog analytics tracking (<ContactLink>contact us</ContactLink> for instructions).
                  Vercel Web Analytics page counts are anonymous and can&apos;t be
                  linked to you, so there is nothing to opt out of
                </li>
                <li>Export your data</li>
              </ul>
              <p className="mb-4">
                To exercise these rights, please <ContactLink>contact us</ContactLink>.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                7. Children's Privacy
              </h2>
              <p className="mb-4">
                LexiKey is designed to support learners of all ages, including
                children. We comply with applicable privacy laws including
                COPPA. If you are a parent or guardian and believe your child
                has provided us with personal information, please{" "}
                <ContactLink>contact us</ContactLink> to have it removed.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                8. Cookies and Local Storage
              </h2>
              <p className="mb-4">
                We use cookies and local storage to:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-input">
                <li>Maintain your session</li>
                <li>Store your preferences and settings</li>
                <li>Enable anonymous user functionality</li>
                <li>Track analytics (anonymized)</li>
              </ul>
              <p className="mb-4">
                You can control cookies through your browser settings, though
                this may affect functionality.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                9. Changes to This Policy
              </h2>
              <p className="mb-4">
                We may update this Privacy Policy from time to time. We will
                notify you of any changes by posting the new Privacy Policy on
                this page and updating the "Last updated" date.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-2xl font-bold">
                10. Contact Us
              </h2>
              <p className="mb-4">
                If you have questions about this Privacy Policy, email
                us at <ContactLink />.
              </p>
            </section>
          </div>
      </div>
    </main>
  );
}
