import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Atkinson_Hyperlegible_Next, Lexend } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { ClerkProvider } from "@clerk/nextjs";
import { AnonymousUserProvider } from "@/contexts/AnonymousUserContext";
import { AccessibilityStyler } from "@/components/AccessibilityStyler";
import { ThemeProvider } from "@/components/theme-provider";
import { PostHogProvider } from "@/components/PostHogProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Footer } from "@/components/Footer";
import { DISPLAY_SCRIPT } from "@/lib/settings";

// All three are under the SIL Open Font License and served from our own domain.
// Only the default is preloaded; the others download when someone picks them.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  adjustFontFallback: false, // Next has no metrics for this font, and warns
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  preload: false,
});

// The author's own files, unmodified: the licence reserves the font's name.
const openDyslexic = localFont({
  variable: "--font-opendyslexic",
  src: [
    { path: "./fonts/OpenDyslexic-Regular.woff2", weight: "400" },
    { path: "./fonts/OpenDyslexic-Bold.woff2", weight: "700" },
  ],
  // Drawn much bigger than the others at the same size
  declarations: [{ prop: "size-adjust", value: "88%" }],
  adjustFontFallback: false,
  preload: false,
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lexikey.org';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  alternates: {
    canonical: '/',
  },
  title: {
    default: "LexiKey - Free Spelling Practice & Typing Games for Kids",
    template: "%s | LexiKey",
  },
  description: "Free spelling practice through typing. Help kids learn to spell with phonics-based games and repetition. Perfect for struggling spellers, dyslexic learners, and homeschool families.",
  keywords: [
    // Broad terms (top of funnel)
    "spelling practice for kids",
    "spelling games online free",
    "learn to spell",
    "spelling practice app",
    "typing games for kids",
    "how to improve spelling",
    "spelling homework help",
    // Phonics/Education terms
    "phonics practice online",
    "orton gillingham at home",
    "multisensory spelling",
    "phonics typing games",
    "learn spelling patterns",
    // Specific needs (bottom of funnel)
    "dyslexia spelling practice",
    "spelling for struggling readers",
    "spelling intervention program",
    "muscle memory spelling",
  ],
  authors: [{ name: "LexiKey" }],
  creator: "LexiKey",
  publisher: "LexiKey",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/favicon.svg",
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: baseUrl,
    siteName: "LexiKey",
    title: "LexiKey - Free Spelling Practice & Typing Games for Kids",
    description: "Free spelling practice through typing. Help kids learn to spell with phonics-based games. Perfect for struggling spellers and homeschool families.",
    images: [
      {
        url: `${baseUrl}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "LexiKey - Free Spelling Practice & Typing Games for Kids",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LexiKey - Free Spelling Practice & Typing Games for Kids",
    description: "Free spelling practice through typing. Help kids learn to spell with phonics-based games. Perfect for struggling spellers and homeschool families.",
    images: [`${baseUrl}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

// Clerk's sign-in and account windows, in the site's colours and type
const CLERK_APPEARANCE = {
  variables: {
    fontFamily: "inherit",
    fontSize: "1rem",
    borderRadius: "0.75rem",
    colorBackground: "var(--card)",
    colorForeground: "var(--foreground)",
    colorMuted: "var(--muted)",
    colorMutedForeground: "var(--muted-foreground)",
    colorPrimary: "var(--primary)",
    colorPrimaryForeground: "var(--card)",
    colorInput: "var(--card)",
    colorInputForeground: "var(--foreground)",
    colorNeutral: "var(--foreground)",
    colorDanger: "var(--bad)",
    colorSuccess: "var(--good)",
    colorRing: "var(--ring)",
  },
  // Clerk's own edges are too faint to see
  elements: {
    formFieldInput: { border: "1px solid var(--input)" },
    socialButtonsBlockButton: { border: "1px solid var(--input)" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lexikey.org';
  
  return (
    <html
      lang="en"
      className={`${atkinson.variable} ${lexend.variable} ${openDyslexic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "LexiKey",
              description: "Free spelling practice through typing. Help kids learn to spell with phonics-based games and repetition.",
              url: siteUrl,
              applicationCategory: "EducationalApplication",
              operatingSystem: "Web",
              audience: {
                "@type": "EducationalAudience",
                educationalRole: "student",
                audienceType: "Students, parents, teachers, homeschool families",
              },
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
              },
              keywords: "spelling practice, typing games, phonics, learn to spell, kids education",
            }),
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <PostHogProvider>
          <ClerkProvider dynamic afterSignOutUrl="/" appearance={CLERK_APPEARANCE}>
            <ConvexClientProvider>
              <ThemeProvider
                attribute="class"
                defaultTheme="dark"
                enableSystem
                disableTransitionOnChange
              >
                <AnonymousUserProvider>
                  <AccessibilityStyler />
                  <ErrorBoundary>
                    <div className="flex-1">
                      {children}
                    </div>
                  </ErrorBoundary>
                  <Footer />
                </AnonymousUserProvider>
              </ThemeProvider>
            </ConvexClientProvider>
          </ClerkProvider>
        </PostHogProvider>
        <Analytics />
      </body>
    </html>
  );
}
