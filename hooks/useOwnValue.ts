import { useState } from "react";

/**
 * A saved value that is not one of the choices on offer, or null. It stays
 * while the page is open: once someone tries a choice, nothing else on the page
 * can bring their own value back.
 */
export function useOwnValue<T extends string | number>(
  saved: T,
  choices: T[],
): T | null {
  const [own, setOwn] = useState<T | null>(null);
  if (saved !== own && !choices.includes(saved)) setOwn(saved);
  return own;
}
