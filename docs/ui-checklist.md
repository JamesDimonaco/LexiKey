# UI checklist

Use this for every review of the interface, so each review marks the same things.
Each line is pass or fail, on every screen it applies to. A fail needs steps to
repeat it. An opinion is not a fail: write it under "Ideas", with no mark.

**Score:** passes out of 40. "Not checked" counts as a fail.

**Screens:** first visit, setup, one word at a time, words in a line, listening (both
ways), results, challenges (setup, both kinds of run, result, signed-out invite), placement test and its result, settings, tour, error, not found, and
the pages in `app/(content)`. Signed in too: account merge, placement prompt, streaks.

**Test at:** 1280 and 375 pixels wide, dark and light. Then the worst case: 375 wide,
Largest text, extra wide spacing, OpenDyslexic.

## A. Keyboard and focus

1. Everything works with the keyboard alone, start to finish of a session.
2. Focus is always visible, and never under a pinned box or off the screen.
3. Tab order follows the order on the page.
4. After a screen changes or a dialog closes, focus lands somewhere useful, never lost.
5. Pressing Space, Enter or a letter never does two things, or something by surprise.
6. Any instruction that names a key is true.
7. If typing stops (focus is lost), the screen says so and typing starts it again.
8. Everything you press is at least 44 pixels high, except links inside text.
9. A phone keyboard that does not name its keys can still finish every session.

## B. Screen readers and other tools

10. axe finds no violations in all four themes.
11. Every control has a name that says what it does, and its state is announced.
12. One h1, headings in order, and landmarks for header, main and footer.
13. The next word, right or wrong, and each new step are announced once, and are true.
14. Listening mode never gives the word away, unless the person asks to see it.
15. Windows high contrast still shows focus, choices, progress and right or wrong.
16. With "reduce motion" on, nothing slides, falls or fades.

## C. Reading

17. Text is 4.5:1 or more, and control edges 3:1, in all four themes.
18. No state is shown by colour alone.
19. No text under 14 pixels, no all-capitals, no justified text, no italic paragraphs.
20. Lines of body text are under 80 characters. Line height is 1.5 or more.
21. Every reading setting changes every screen, straight away, and survives a reload.
22. Nothing is cut off, overlaps or scrolls sideways, at 400% zoom and the worst case.
23. No word breaks across lines at the default size.
24. The word being typed stays in view.

## D. Words on screen

25. Plain words, sentences under 20 words, one idea each. No jargon without a reason.
26. One name for one thing everywhere. Buttons say what happens.
27. One spelling style (US) across the app.
28. Errors and empty screens say what happened and what to do next.
29. Numbers are right at the edges: first word, last word, 0, 1, 100%, level 1 and 10.
30. Nothing shows a clock or a speed unless asked, scolds, or compares the person with others.

## E. Layout and feel

31. One yellow button in view at a time, and it is the next thing to do.
32. The next step is in view without scrolling, at default size, on 1280 x 720 and 375 x 667.
33. The same thing looks the same everywhere: cards, buttons, choices, headings.
34. Spacing is even and edges line up.
35. Colours come from the tokens in `globals.css`, never raw values.
36. No layout jump on load, when a setting changes, or between words.
37. A press shows a response at once.

## F. Safety

38. Nothing is lost without asking or an undo: three or more words typed, settings, saved progress.
39. Opening a page never changes saved settings or progress.
40. No errors in the browser console from our own code.
