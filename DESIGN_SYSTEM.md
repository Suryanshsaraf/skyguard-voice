# SkyGuard Voice — Design System

A reference for the "synoptic instrument" design language, so future work stays consistent.
SkyGuard Voice is a mission-critical weather-operations console; the system is tuned for calm
authority, information density and legibility, and for making status and uncertainty unmistakable.

## 1. Principle: cool brand, warm = alarm

The single rule that holds the whole system together:

- **One cool brand colour (instrument cyan) carries all interaction** — primary buttons, links,
  active navigation, focus rings, the pressure series on charts.
- **Warm colours are reserved exclusively for status** — amber (watch), red (alert),
  violet (maintenance), green (normal). A warm colour on screen always means "pay attention,"
  never "this is a control."

This keeps the interface quiet by default and lets genuine urgency stand out.

## 2. Colour tokens

All colours are HSL CSS variables in `src/index.css`, exposed to Tailwind in `tailwind.config.js`.
They are **theme-aware**: dark is the default (`:root`), light is `:root[data-theme="light"]`, and the
OS preference is honoured on first load when nothing is stored. Never hardcode palette classes
(`text-rose-400`, `#2dd4bf`); always use the tokens so both themes stay correct.

### Surfaces & ink
| Token | Dark | Light | Use |
|---|---|---|---|
| `background` | deep slate ink | cool chart-paper | app canvas |
| `card` | lifted slate | white | panels |
| `popover` | raised slate | white | menus, tooltips, overlays |
| `muted` / `secondary` | subtle fills | subtle fills | chips, hovers, wells |
| `border` / `border-strong` | hairlines | hairlines | dividers, outlines |
| `foreground` / `muted-foreground` | ink / grey | ink / grey | text hierarchy |

### Brand / interactive
| Token | Role |
|---|---|
| `primary` (instrument cyan) | buttons, links, active nav, focus, pressure series |
| `accent` | neutral subtle hover surface for ghost/outline controls |
| `ring` | focus outline (cyan) |

### Status (the only warm colours) — each paired with a **shape**, never colour alone
| Status token | Colour | Shape |
|---|---|---|
| `normal` | green | ● circle |
| `watch` | amber | ◆ diamond |
| `alert` | red | ▲ triangle |
| `maintenance` | violet | ■ square |
| `info` (in review) | periwinkle | ◌ ring |
| neutral | grey | – dash |

### Data-visualisation
`chart-pressure` (cyan), `chart-temperature` (amber), `chart-humidity` (violet),
`chart-flag` (rose, for flagged points). One accent per chart; low-contrast grid; mid-tones chosen
to read on both themes. Pass chart colours as `hsl(var(--chart-*))` — recharts resolves them, so
charts recolour with the theme.

## 3. Typography

One engineered family plus native Indian scripts in the fallback stack (loaded in `__root.jsx`):

- **IBM Plex Sans** — UI, headings, display. Technical and serious; distinct from generic defaults.
- **IBM Plex Mono** (`.num`, `font-mono`, `tabular-nums`) — values, IDs, timestamps, readouts.
- **Noto Sans Devanagari + Noto Sans Tamil** — in the font stack so Hindi/Marathi/Tamil
  transcripts and prompts render correctly. This is required; do not drop them.

Scale: display 26–31px / h2 ~15px semibold / body 14px / small 12.5px / label 11px.
**Labels are sentence case, not all-caps tracked eyebrows.** `.eyebrow` is a quiet 11px medium label.

## 4. Spacing, radius, elevation

- **Spacing:** 4px base (4 / 8 / 12 / 16 / 20 / 24 / 32 / 48). Page gutters 16 → 32. Section rhythm 24 (`space-y-6`).
- **Radius by hierarchy** (not one radius on everything): panel `rounded-xl`, well/input `rounded-lg`/`rounded-md`, pills full.
- **Elevation:** glass panels (`bg-card/70` + `backdrop-blur-xl`) over the aurora, a theme-aware
  `--panel-shadow`, and a glowing edge that follows the cursor.

## 5. Motion & visual effects

The console uses a library of motion effects in `src/components/fx/`, built on `framer-motion`
(already a dependency) and CSS. They follow the patterns of Aceternity UI, Motion Primitives and
ReactBits, but are written in-house so there are no new packages.

| Effect | File / class | Where it is used |
|---|---|---|
| Aurora backdrop + dot grid + grain | `fx/Aurora.jsx` | behind the whole console (in `AppShell`) |
| Glass panels with cursor spotlight and glowing edge | `.panel` in `index.css` | every panel; one `pointermove` listener in `AppShell` drives it |
| Moving border beam | `fx/BorderBeam.jsx` | alert stations, open weather incidents, high-priority tickets, live call, brand mark |
| Blur-in text | `fx/TextEffect.jsx` | page and hero titles (with `.ink-gradient`) |
| Shimmer text | `.text-shimmer` | shell pipeline line, loading labels |
| Count-up numbers | `fx/NumberTicker.jsx` | KPI tiles, station readouts, maintenance summary, gauges |
| Radial confidence gauge | `fx/RadialGauge.jsx` | incident hero, call result |
| Decoding reference codes | `fx/DecryptText.jsx` | station and incident codes in hero headers |
| Staggered entrances | `fx/Stagger.jsx` | lists, grids and bento sections |
| Gliding segmented filter | `fx/Segmented.jsx` | station status, incident category |
| Radar sweep | `.radar-sweep` | Overview hero radar, station network map |
| Monsoon rain + telemetry particles | `fx/Rain.jsx`, `fx/Particles.jsx` | Overview hero |
| Voice waveform | `fx/Waveform.jsx` | live call, dictated repair notes, sidebar voice link |
| Animated weather illustration | `fx/EmptyState.jsx` | loading and empty states (instead of Lottie files) |
| Page transition | `AppShell` | every route change (blur + rise) |
| Floating nav dock with gliding active pill | `AppShell` › `NavDock` (`layoutId`) | primary navigation on every console page |

Rules:
- **Effects carry meaning.** Beams mark what needs attention (alert, open weather, high priority, live
  call); the radar plots real stations; waveforms appear only while voice is active.
- **Reduced motion is respected.** `MotionConfig reducedMotion="user"` wraps the console, a global
  `prefers-reduced-motion` rule stops CSS animation, `NumberTicker`/`RadialGauge` jump to the final
  value, and `Particles` draws one still frame.
- **Clear filters after entrances.** An element left at `filter: blur(0px)` breaks backdrop blur for
  the glass panels inside it, so entrances end with `transitionEnd: { filter: "none" }`.
- Tailwind only generates literal class names; never build classes like `` `text-${tone}` ``.

## 6. Core components

Presentational primitives (props stable; restyle internals, don't change contracts):

| Component | Role |
|---|---|
| `StatusPill` | status as colour **+ shape glyph + text**. Map new statuses in `STATUS_TONE`. |
| `SeverityMeter` | severity as a 1–3 bar meter (low/medium/high). |
| `ConfidenceBar` | calibrated gauge with quartile ticks and a High/Moderate/Low band. |
| `SectionHeader` | standard panel header (label + title + optional controls). |
| `PageHeader` | page title block; controls wrap below the title on narrow widths. |
| `KpiRow` | stat tiles with a tone accent stripe when a count needs attention. |
| `ReadingChart` | area chart; pass a `hsl(var(--chart-*))` colour; flagged points marked. |
| `NetworkHero` | Overview hero: radar of real stations, rain, particles, network-health bar, simulator toolbar. |
| `Timeline` | compact audit rail; latest event highlighted. |

`.panel` (base surface), `.well` (sunken evidence surface), `.eyebrow` (quiet label), `.num`
(tabular mono), `.row-hover` are shared classes in `index.css`.

## 7. Status vocabulary → tone

Defined once in `StatusPill.STATUS_TONE`. Station (normal/watch/alert/maintenance), anomaly severity
(low→info, medium→watch, high→alert) and status, incident category (weather→alert, fault→maintenance,
review→watch) and status (open→watch, in_review→info, closed→neutral), ticket status/priority,
and call status/outcome all resolve through this one map, so a status looks the same everywhere.

## 8. Accessibility & themes

- WCAG AA contrast in both themes; status colours darkened on light for text contrast.
- Visible keyboard focus: 2px cyan ring/outline on every interactive element.
- Status never by colour alone (shape + text on every pill; bars on severity; ticks on confidence).
- Dark default, light tuned for daylight field use; theme stored in `localStorage`
  (`skyguard_theme`) and applied via `data-theme` on `<html>` in an effect (SSR-safe).
- Responsive from desktop to phone. There is no sidebar: navigation is a floating frosted-glass dock
  (`fixed bottom-4`, pinned to dark tokens with `data-theme="dark"`) that shows icon + label from `md` up and
  icons with tooltips below, so it never wraps. `main` carries `pb-28` so content clears it. Brand, telemetry,
  clock, voice-link popover, product tour, theme and the combined operator/"View as" control live in the top bar.

## 9. Guardrails

Presentation only. Data loading and actions keep going through `src/lib/data.js` and
`src/lib/server-fns.js` with the same inputs; business logic, server code, DB and schema are untouched.
Read `window`/`document`/`localStorage` only in effects or handlers. Format dates/numbers with an
explicit locale and `Asia/Kolkata` (reuse `src/lib/format.js`). No new runtime dependencies.

## 10. Landing page (`/`)

A scroll-driven product page in `src/components/landing/`, routed by `src/routes/index.jsx` (the console
Overview is at `/overview`; `/landing` redirects to `/`)
(client-rendered, always dark via `data-theme="dark"` on its wrapper so it never flashes light).
It reads live stations and incidents through `fetchStations` / `fetchIncidents`, and tells its story
with the product's own engine: `buildPrompt` writes the call script and `classifyReply` classifies the
caretaker's reply, so every number shown is real output, not marketing copy.

| Act | Component | Scroll / motion technique |
|---|---|---|
| Hero | `Hero.jsx` | Aceternity Spotlight, rain, particles, compass radar of live stations, Motion Primitives TextLoop, Magnetic CTA; content lifts and radar shrinks/turns on scroll |
| The 2 a.m. problem | `Problem.jsx` | ReactBits ScrollReveal (words brighten with scroll); one reading forks into two outcome cards that slide together |
| The console | `Showcase.jsx` | Aceternity Container Scroll: tilted screen flattens and settles, showing a live mini console |
| How it works | `HowItWorks.jsx` | Pinned sticky story with a tracing rail; five vignettes (path-drawn chart, ringing call, typewriter + classifier, branching route, dictated repair + audit log) |
| Languages | `Sections.jsx › Languages` | ReactBits ScrollVelocity marquees of the real caretaker replies; Tilt cards in native scripts |
| Numbers | `Sections.jsx › Numbers` | Count-up on view, values from `DEFAULT_DETECTION_CONFIG` |
| Features / roles | `Sections.jsx` | Tilt bento with micro-animations; role cards list the nav each role really sees (`navFor`) |
| Close | `Sections.jsx › FinalCta` | Aceternity Lamp |

Shared scroll primitives live in `landing/scroll.jsx` (ScrollReveal, VelocityMarquee, Tilt, Magnetic,
TextLoop, useTypewriter, InViewNumber, Reveal, Lamp, Spotlight). Lessons recorded while building it:
- Don't combine framer `pathLength` with `vector-effect: non-scaling-stroke`; the dash maths breaks and
  lines stop short.
- Sticky sections need `overflow-x: clip` (not `hidden`) on ancestors.
- Side-by-side scroll choreography should switch off when the layout stacks on phones.
