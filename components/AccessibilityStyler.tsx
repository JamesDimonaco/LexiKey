"use client";

import { useEffect } from "react";
import {
  applyDisplay,
  getSettings,
  subscribeToSettings,
} from "@/lib/settings";

/** Keeps <html> in step with the reading settings */
export function AccessibilityStyler() {
  useEffect(() => {
    const apply = () => applyDisplay(getSettings());
    apply();
    return subscribeToSettings(apply);
  }, []);

  return null;
}
