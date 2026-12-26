"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  subscribeToSettings,
} from "@/lib/settings";
import type { AccessibilitySettings } from "@/lib/types";

/**
 * The person's settings. The server renders with the defaults and the browser
 * swaps in the saved ones before anyone can touch a control, so a form can
 * never show, or save back, defaults over real choices.
 */
export function useAccessibility() {
  const settings = useSyncExternalStore(
    subscribeToSettings,
    getSettings,
    () => DEFAULT_SETTINGS,
  );

  return { settings, updateSettings, resetSettings };
}

function updateSettings(updates: Partial<AccessibilitySettings>) {
  saveSettings({ ...getSettings(), ...updates });
}

function resetSettings() {
  saveSettings(DEFAULT_SETTINGS);
}
