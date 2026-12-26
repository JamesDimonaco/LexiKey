# LexiKey

Typing practice organised by phonics rules (Orton-Gillingham) to reinforce spelling for dyslexic
students. Not a WPM trainer. Practice is calm and is the default: no timer, no score to beat. Challenges
(`app/practice/challenges/`) are the one opt-in game, for signed-in people only. Teachers and schools (B2B) are
the revenue; the free B2C tier is the funnel.

## Stack and commands

- Next.js 16 (App Router, React Compiler on), Convex, Clerk, Tailwind CSS 4, PostHog. pnpm.
- next-themes with dark as default. Colours are tokens in `app/globals.css` (`bg-card`, `text-muted-foreground`,
  `text-good`...) that already cover light, dark and high contrast. Use them, not `gray-500` with a `dark:` pair.
- `pnpm dev` (Next + `convex dev` in parallel), `pnpm build`, `pnpm lint`.
- `pnpm test` runs Vitest on the Challenges rules and Convex functions. The rest has no tests.
- `npx next build` is the definitive React Compiler check.
- TTS: pre-rendered ElevenLabs MP3s in `public/audio/<voice>/`, built by
  `node --env-file=.env.local scripts/generate-tts.mts`. Web Speech API is the fallback.

## Rules

- Local-first keystrokes: NEVER write individual keystrokes to Convex. Validate typing in the
  browser, track hesitations (>1.5s goes to the review bucket) locally, persist session summaries only.
- Words stay categorised by phonics rules. Quality over quantity; context sentences for TTS.
- Not greenlit, don't build unprompted: TTS by default, kid-first results screen, teacher IEP report.

- Reading settings (`lib/settings.ts`) become `data-*` attributes on `<html>`; `globals.css` holds what they do.
  Never write settings on load: only a person changing one may save. Size text in `rem` so Text size works.
- Columns use container sizes (`@md:`), not screen sizes (`md:`): container `rem` follows Text size, so big text
  gets fewer columns. Check layouts at Largest with extra-wide spacing.
- One yellow button (`variant="action"`) in view at a time. State is shown by shape and colour, never colour alone.
- Fonts are self-hosted (OFL). No dyslexia font has good evidence; OpenDyslexic stays as a preference. Keep
  letter and word spacing moving together. Don't subset or edit the OpenDyslexic files: its name is reserved.

## Where things live

- Identity lane: personal.
- Vercel project `lexi-key` (lexikey.org). Production builds run `npx convex deploy` first
  (`vercel.json`), so a push to `main` deploys Convex prod too.
- Convex: dev `capable-hippopotamus-953`, prod `prestigious-snail-572`.
- Auth: Clerk.
- PostHog project 252090. Query with `phog personal 252090 "<HogQL>"`. Funnel to watch:
  `practice_word_completed` per person and `practice_session_completed`.
- Env: `.env.local`. `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`,
  `CLERK_SECRET_KEY`, `CLERK_JWT_ISSUER_DOMAIN`, `CLERK_WEBHOOK_SECRET`, `NEXT_PUBLIC_POSTHOG_KEY`,
  `NEXT_PUBLIC_POSTHOG_HOST`, `ELEVENLABS_API_KEY` (TTS script only).

## Review checklist

- UI work: mark it against `docs/ui-checklist.md`, pass or fail. Reviews without it drift.
- React Compiler makes render purity load-bearing. Watch side effects in lazy `useState`
  initialisers and module-level cache mutation during render.
- AdaptiveEngine treats some PostHog events as alarms (`insufficient_words_for_level`). Word-pool
  changes can turn an alarm into routine noise; check alarm semantics on pool-math changes.
- Contrast: text tokens are 4.5:1 or more on every surface, `border-input` 3:1. `border-border` is decoration
  only. Flag raw colours, and check any token change in all four themes.
- Pick-one controls use `components/ui/choice-group.tsx` (native radios). Catch custom `role="radio"` buttons.
- Lint has accepted pre-existing problems. Review the diff only; new files add zero.
- Client-only work in render (Math.random, localStorage) relies on the `userProgress.isLoading`
  gate for SSR safety. Check the gate still wraps it.

## Gotchas

- Challenges rules live in `lib/challenges.ts` and `lib/challengeRun.ts`. Convex imports the first, so nothing
  it imports may touch the browser or PostHog. Changing `setupKey` orphans people's best scores.
- A run never lowers a level, and never touches pace, totals or tricky words.
- Convex deletes graduated words reactively before results render. The results screen replays the
  3-in-a-row graduation rule against a session-start snapshot instead.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
