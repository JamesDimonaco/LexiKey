"use client";

import Link from "next/link";
import { SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { Settings } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/hooks/usePostHog";

export function Header() {
  return (
    <SiteHeader>
      <Button variant="ghost" asChild className="max-sm:px-2.5">
        <Link href="/settings" data-tour="settings-button">
          <Settings aria-hidden="true" />
          <span className="max-sm:sr-only">Settings</span>
        </Link>
      </Button>
      <SignedOut>
        <SignInButton mode="modal">
          <Button
            variant="ghost"
            className="max-sm:px-2"
            onClick={() => trackEvent("sign_in_clicked")}
          >
            Sign in
          </Button>
        </SignInButton>
        <SignUpButton mode="modal">
          {/* No room on a phone: the sign-in window and the results screen
              both offer an account */}
          <Button
            className="max-sm:hidden"
            onClick={() => trackEvent("sign_up_clicked")}
          >
            Sign up
          </Button>
        </SignUpButton>
      </SignedOut>
      <SignedIn>
        <UserButton />
      </SignedIn>
    </SiteHeader>
  );
}
