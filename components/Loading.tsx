"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/** Some school networks block sign-in, and then this would never end */
const SLOW_MS = 8000;

export function Loading() {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    // As tall as what replaces it, so the footer doesn't jump
    <div className="min-h-[calc(100dvh-10rem)] py-24 text-center">
      <p role="status" className="text-xl text-muted-foreground">
        {isSlow
          ? "This is taking a while. Check your internet, then try again."
          : "Getting your practice ready…"}
      </p>
      {isSlow && (
        <Button className="mt-6" onClick={() => window.location.reload()}>
          Try again
        </Button>
      )}
    </div>
  );
}
