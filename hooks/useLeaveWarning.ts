"use client";

import { useEffect } from "react";

const QUESTION = "Stop here? Your words won't be saved.";

/** Below this, there is too little typed to be worth asking about */
export const WORDS_WORTH_ASKING_ABOUT = 3;

/** Nothing saves until the end, so ask before a link, Back, a reload or a closed
 * tab throws the words away. */
export function useLeaveWarning(isActive: boolean) {
  useEffect(() => {
    if (!isActive) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();

    const onClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // Opens elsewhere
      const link = (e.target as Element).closest("a");
      if (!link?.href || link.target === "_blank") return;
      if (link.pathname === window.location.pathname) return;
      if (window.confirm(QUESTION)) {
        // Or a link that loads a whole page would ask again
        window.removeEventListener("beforeunload", onBeforeUnload);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };

    // Back and forward. Not in TypeScript's types yet; older browsers just go.
    const { navigation } = window as { navigation?: EventTarget };
    const onNavigate = (event: Event) => {
      const e = event as Event & {
        navigationType: string;
        destination: { url: string };
      };
      if (e.navigationType !== "traverse" || !e.cancelable) return;
      const { pathname } = new URL(e.destination.url);
      if (pathname === window.location.pathname) return;
      if (!window.confirm(QUESTION)) e.preventDefault();
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    navigation?.addEventListener("navigate", onNavigate);
    // Before the link's own handler
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      navigation?.removeEventListener("navigate", onNavigate);
      document.removeEventListener("click", onClick, true);
    };
  }, [isActive]);
}
