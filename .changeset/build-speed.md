---
'clarusjs': minor
---

Faster builds of large sites, and a build that says what it's doing. A 188-page Markdown course (each lesson a few MB of highlighted code) built in 4m 39s, three minutes of it before Vite printed anything; it now builds in 1m 27s.

- Each file is parsed and checked for state once per source text. Vite's builder resolves the config again for each environment, so the plugin's config hook runs three times in one build, and each run parsed and client-compiled every page again: one page was parsed 32 times.
- The template parser takes plain text in runs instead of a character at a time, and matches tag and attribute names in place: about half the time on a page of highlighted code, and a quarter off each compile.
- Progress while it builds: reading components, finding islands, compiling pages and prerendering report their progress once they take over a second (one line rewritten in place on a terminal, a line every tenth or every 5 seconds in CI logs), and how long they took. `vite build` ends with one line: the pages built, the total time, and how it split between reading, the client and server builds, prerendering and the checks. Quick phases say nothing, and `logLevel` is respected.
