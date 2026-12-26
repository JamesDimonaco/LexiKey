import type { AccessibilitySettings } from "./types";

const SETTINGS_KEY = "lexikey-accessibility";
/** The attributes for <html>, saved ready-made so a page can apply them before
 * it paints. See DISPLAY_SCRIPT. */
const DISPLAY_KEY = "lexikey-display";
const VERSION = 2;

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  font: "atkinson",
  textSize: "medium",
  letterSpacing: "normal",
  highContrast: false,
  largeCursor: false,
  sessionWordCount: 20,
  capitalFrequency: "never",
  punctuationFrequency: "never",
  strugglePercent: 30,
  newPercent: 50,
  confidencePercent: 20,
  startingBoosters: 2,
  showHints: false,
  dictationMode: false,
  blindMode: false,
  voice: "alice",
  voiceSpeed: 1,
  showTimerPressure: false,
  showTypingSpeed: false,
};

/**
 * Version 1 saved every setting on every visit, so its values may be old
 * defaults nobody chose. Helvetica, 24px, 2px and typing speed on were those
 * defaults: they move to the new ones. Anything else was picked by hand, so it keeps its meaning.
 */
function fromVersion1(saved: {
  font?: string;
  fontSize?: number;
  letterSpacing?: number;
}): Partial<AccessibilitySettings> {
  const size = saved.fontSize ?? 24;
  const spacing = saved.letterSpacing ?? 2;
  return {
    font:
      saved.font === "arial" || saved.font === "opendyslexic"
        ? saved.font
        : DEFAULT_SETTINGS.font,
    textSize:
      size <= 20
        ? "small"
        : size <= 26
          ? "medium"
          : size <= 32
            ? "large"
            : size <= 40
              ? "xlarge"
              : "xxlarge",
    letterSpacing: spacing <= 2 ? "normal" : spacing <= 5 ? "wide" : "wider",
    showTypingSpeed: DEFAULT_SETTINGS.showTypingSpeed,
  };
}

function load(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const saved = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      ...(saved.version === VERSION ? {} : fromVersion1(saved)),
    };
  } catch {
    // Blocked storage or broken JSON
    return DEFAULT_SETTINGS;
  }
}

let current: AccessibilitySettings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): AccessibilitySettings {
  current ??= load();
  return current;
}

/** Saves only when someone changes something. A visit never writes. */
export function saveSettings(next: AccessibilitySettings) {
  current = next;
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ ...next, version: VERSION }),
    );
  } catch {
    // Blocked storage: the change still applies to this visit
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToSettings(listener: () => void) {
  // Another tab changed them
  const onStorage = (e: StorageEvent) => {
    if (e.key !== SETTINGS_KEY && e.key !== null) return;
    current = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Puts the reading settings on <html>, where globals.css turns them into type
 * and colour. */
export function applyDisplay(settings: AccessibilitySettings) {
  const attributes = {
    "data-font": settings.font,
    "data-text-size": settings.textSize,
    "data-letter-spacing": settings.letterSpacing,
    "data-contrast": settings.highContrast ? "high" : "normal",
    "data-marker": settings.largeCursor ? "large" : "normal",
  };
  for (const [name, value] of Object.entries(attributes)) {
    document.documentElement.setAttribute(name, value);
  }
  try {
    localStorage.setItem(DISPLAY_KEY, JSON.stringify(attributes));
  } catch {
    // Only costs a flash of default type on the next page load
  }
}

/** Runs in <head>, before first paint, so nobody sees the wrong font flash by. */
export const DISPLAY_SCRIPT = `try{var a=JSON.parse(localStorage.getItem("${DISPLAY_KEY}"));for(var k in a)document.documentElement.setAttribute(k,a[k])}catch(e){}`;
