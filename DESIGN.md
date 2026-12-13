# DESIGN.md: firstfluke.com

The visual contract for the FIRST FLUKE company site (Korean `/`, English `/en/`,
Japanese `/ja/`, privacy pages). Written with the oma-design skill during the
2026-12 redesign. Implementation lives in `components/site/`, tokens in
`app/globals.css`.

## 0. How this direction was chosen

- **Route.** oma-design `external-design-skills.md` row "other new web art
  direction, whole-page visual composition, authorized overhaul" selected
  **Taste** (`design-taste-frontend`, tasteskill 2.5.1, upstream
  `Leonxlnx/taste-skill`, loaded with `bunx skills use` on 2026-12-12). Not
  chosen: Interface Design (product UI, not a marketing page) and Impeccable
  (critique or polish of an existing direction, not an overhaul). Recorded as
  `design.route-selection` with `oma state emit`.
- **Kind.** Taste kind `software`: a company that builds and runs its own AI
  products, which also builds services and websites for customers. That kind
  allows one live effect (the 3D hero), one or two scroll moments, real product
  screens in frames and counters.
- **Brief over supplier.** The owner's brief wins where Taste's house rules
  differ, and the project keeps its own stack (Next.js static export, Tailwind
  4, Motion) instead of the Taste kit files:
  - Motion runs in full for everyone. No `prefers-reduced-motion` variant, no
    static or lite page (owner: "동작줄이기 하지마"). Taste's reduced-motion
    rest state and its ban on a smooth-scroll library are not applied.
  - Lenis smooth scrolling is used (owner asked for smooth scroll).
  - Charts carry a source line under them (owner asked for the source on every
    figure); Taste's "no caption under a visual" does not apply to data sources.
  - The footer keeps the business registration number, phone and address
    (legal text stays); Taste's contact rule 9 does not apply.
  - Brand palette and the existing logo, mascot and product icons are kept;
    Taste's dealt palettes are not used.
- **Decisions made without asking** (the brief said to choose and record):
  1. Direction "Deep water, first light". The hero defines fluke as a stroke
     of luck. The four leaves of the First Fluke logo float above a night
     sea under a clover-green moon.
  2. Navigation separates what the company runs from what it builds for
     customers: `솔루션` (own products) is one entry; `서비스 구축` and
     `홈페이지 구축` are two entries in their own group (`함께 구축` in the
     phone menu), each with its own section. The owner's draft labels are
     used as written.
  3. Ordering: hero, brand ticker, about, numbers, engineering story,
     architecture (fullstack-starter, multi-cloud zero-downtime and minimal-cost
     design, six-layer security with three 3D scenes), products, product guide,
     service build, website build (with the search charts), team, contact.

## 1. Visual Theme & Atmosphere

A night sea in the brand's greens. Deep-water sections (hero, numbers, the
oh-my-agent panel, architecture, contact, footer) alternate with paper-light
reading sections (about, products, guide, builds, team) so the page has a rhythm
of dark moments and calm reading. Motion explains things: the clover turns and sinks,
a request travels through the agents, one product at a time comes into focus,
numbers count up, bars rise. Everything readable is HTML; the canvas only
draws the scene.

Retained from the previous site: brand colours, OS font stack, logo, mascot,
product icons, every fact, product, link, legal text and the three languages.
Changed: layout, grounds, type scale, navigation, motion, the hero visual, the
engineering and product presentation, a numbers section, a split build area
with search-visibility charts.

## 2. Color Palette & Roles

| Name | Value | Token | Role |
|---|---|---|---|
| Forest (brand) | `#0f4c3a` | `--color-primary` | Headings and primary buttons on light; "after" bars |
| Clover (brand) | `#7ab94c` | `--color-accent` | Check marks, decoration on light (not text: 2.3:1) |
| Paper | `#fafaf7` | `--color-bg` | Light reading ground |
| Mist | `#e8f0e4` | `--color-bg-soft` | Second light ground, screenshot stages |
| Ink | `#1f2a26` | `--color-fg` | Body text on light (13.9:1 on Paper) |
| Ink muted | `#5c6660` | `--color-fg-muted` | Secondary text on light (5.9:1 on Paper) |
| Line | `#e5e7e2` | `--color-border` | Rules inside content |
| Abyss | `#04140f` | `--color-abyss` | Dark ground: hero, numbers, contact, footer, header |
| Deep | `#0a2a20` | `--color-deep` | Filled cards on Abyss |
| Deep raised | `#0f3528` | `--color-deep-raised` | Active card on Deep, hover |
| Deep line | `#1d4a3a` | `--color-deep-line` | Solid rules and rails on dark |
| Foam | `#eef4ec` | `--color-on-dark` | Text on dark (about 17:1 on Abyss) |
| Foam muted | `#9fb8ab` | `--color-on-dark-muted` | Secondary text on dark (about 8.9:1 on Abyss) |
| Moonlight | `#b8e986` | `--color-glow` | Figures, accents and the primary button on dark (about 13:1 on Abyss) |
| Chart base | `#7d9388` | `--color-chart-base` | "Before" bars (3.3:1 on white) |

No translucent white table grids: cards on dark are solid `Deep`, chart
baselines are solid Forest.

## 3. Typography Rules

Operating-system fonts only; no web fonts are loaded.

- `--font-sans`: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
  Roboto, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif`
  (Korean and English).
- `--font-sans-ja` on `html:lang(ja)`: `system-ui, -apple-system, "Hiragino
  Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Yu Gothic", Meiryo,
  "Noto Sans JP", sans-serif`, `line-break: strict`, `palt` on headings.
- Korean wraps between words (`word-break: keep-all`).

| Role | Font | Size | Weight | Line Height | Letter Spacing | Features | Notes |
|---|---|---|---|---|---|---|---|
| Hero h1 | sans | 2.6rem, 3.75rem from sm, 5.25rem from lg | 800 | 1.12, 1.06 from lg | -0.03em | | Two dictionary lines, each rises from a mask on load |
| Section h2 (`display-2`) | sans | clamp(2rem, 4.4vw, 3.75rem) | 800 | 1.14 | -0.03em | `palt` in ja | One scale for every h2 |
| Figure | sans | clamp(3.5rem, 8vw, 6.75rem) | 800 | 1 | -0.045em | tabular-nums | Numbers section |
| Chart figure | sans | 2.1rem, 3rem from md | 800 | 1 | -0.04em | tabular-nums | |
| Lead | sans | 22px, 28px from md | 700 | 1.35 | -0.01em | | Build sections |
| About text | sans | 19 / 22 / 26px | 400-600 | 1.75 to 1.65 | | | Word-by-word reveal |
| Body | sans | 16-17px | 400 | 1.7-1.85 | | | |
| Eyebrow | sans | 13px, 14px from md | 600 | | 0.18em | uppercase | Only the hero slogan and the phone menu's group headings; sections open with their h2 |
| Code / labels | mono | 12.5-15px | 400-700 | | | | oh-my-agent panel |

## 4. Component Stylings

- **Header** (`site-header.tsx`): fixed, 64px (72px from md). Transparent over
  the hero, Abyss at 92% with blur after 24px of scroll. From 1280px: inline
  menu in four groups separated by 1px rules: 소개 · 엔지니어링 · 아키텍처 |
  솔루션 | 서비스 구축 · 홈페이지 구축 | 팀, then language and `문의하기`
  (inverse button). Below 1280px: a 44px menu button opens a full-screen dialog
  (`role="dialog"`, `aria-modal`, focus moves to close, Tab trapped, Escape
  closes and returns focus, Lenis paused) with group headings 직접 운영 and
  함께 구축. The current section gets `aria-current="location"`. A skip link
  is the first Tab stop.
- **Buttons** (`components/ui/button.tsx`): pill. `primary` Forest/white and
  `secondary` outline on light; `inverse` Moonlight/Abyss and
  `outlineInverse` on dark. Hover lifts 1px, press scales 0.98.
- **Closing actions align right.** A link or button that closes a block (view
  site, see the charts, go to the source, a section's contact button, a FAQ
  answer's link, the engineering intro's GitHub and docs buttons) sits at the
  right edge of that block or column, on desktop and phone. The hero's two
  buttons are the exception: they open the page and follow its left-aligned
  headline.
- **Hero** (`hero.tsx`, `hero-logo-canvas.tsx`, `lib/hero-logo.scene.ts`).
  `lib/hero-logo.geometry.ts` traces the four unequal leaves from
  `public/logo.png`. Rounded faces and bevels pick up moonlight. The pool
  of light below follows the mark as it drifts. Pointer movement tilts the
  mark and draws ripples. Tapping rocks the mark and lights its rim. Scroll
  turns it into the water. The two inline WebP posters (under 10 KB together)
  show the first frame in landscape and portrait. After first paint, an idle
  callback imports three.js. The canvas fades in and renders only while visible.
- **Numbers card**: solid Deep, radius 24px, figure in Moonlight, one line on
  what it measures (in the company's voice: what working with First Fluke
  brought, never a guarantee), one short source line on the left and its
  action on the right. Counts up once in view; the server HTML holds the final
  value.
- **oh-my-agent story** (`oma-section.tsx`): 400svh track, sticky stage. Left
  (lg): agent name, its job. Right: Abyss panel with the
  request, a rail with four nodes, the travelling request and each agent's
  illustrative output; a result bar at the end. The section closes with a
  two-line statement on the team's AI-native development workflow (no
  feature cards).
- **Architecture, multi-cloud & security** (`architecture-section.tsx`,
  `webgl-stage-canvas.tsx`, `lib/architecture-topology.scene.ts`,
  `lib/multicloud-deploy.scene.ts`, `lib/security-defense.scene.ts`): Abyss
  ground with solid Deep containers and Deep line dividers. Three interactive
  Three.js scenes load via dynamic `import()` when scrolled near the viewport
  and pause off-screen: (1) five-plane fullstack-starter topology, (2) five-cloud
  zero-downtime rollout and cost-elastic scaling switcher (AWS, GCP, Azure, OCI,
  VM/Freemium), and (3) six-ring concentric security shield paired with an
  interactive defense-in-depth ledger (HTTPS, WAF, firewall, access control,
  authorization, observability). Readable copy stays in semantic HTML; all
  closing actions align right.
- **Product panel** (`product-showcase-panel.tsx`): white, radius 28px; icon
  beside the name and category (no status badge, no position counter),
  tagline, three features, the external
  link button; the real screenshot in a browser frame on a Mist stage. In the
  Solutions stack each panel pins below the previous one and the covered
  panel scales to 0.94 and darkens.
- **Search-case chart** (`search-case-charts.tsx`): white figure, radius 24px;
  increase, title, two bars (Chart base, Forest) on a Forest baseline, value
  labels, period labels, source. Bars rise and the increase counts with
  scroll, and reverse when scrolling back.
- **Footer** (`footer.tsx`): business information shown in full (not behind a
  toggle), in the order the company's other sites use: 상호, 대표자명, 주소,
  사업자번호, 유선번호, 통신판매업번호. Values are copied as written.
- **Orbit** (`build-service-section.tsx`): the five live product icons on a
  ring around the clover; the ring turns with scroll, labels stay upright.

## 5. Layout Principles

- `wrap` utility: max 80rem, 24px gutters, 48px from md.
- Sections pad 112px top and bottom (160px from md); each opens with its h2,
  top-aligned, with no label above it.
- Two-column splits use 7fr/5fr or 5fr/7fr and stack text first on phones.
- Radius scale: 24px cards, 28px large panels, full pills for buttons and chips.

## 6. Depth & Elevation

- `--shadow-card` for light cards, `--shadow-panel` for the large panels and
  the contact form.
- Fixed layers: header z-50, phone menu z-60, skip link z-70, back-to-top z-40.
- Sticky layers: the oh-my-agent stage and the Solutions stack, inside their
  own sections only.

## 7. Do's and Don'ts

- Do keep every heading, product description and number in the HTML. The
  canvas draws only the sea, sky and clover.
- Do give every figure its source and period. Only publicly checkable values
  (`lib/site-figures.constants.ts`, `lib/medi24-search-case.constants.ts`).
- Do title the search charts as the owner wrote them ("퍼스트플루크가 만든
  사이트 도입 후 검색 노출 변화") with one short line saying they are values
  measured on a real site we built; keep the four chart titles, periods and
  source names as medi-24.com states them, and the medi-24.com link.
- Don't state a token saving for oh-my-agent (the claim was withdrawn).
- Do right-align every closing action (section 4).
- Do describe 서비스 구축 with what the company demonstrably runs (its five
  products, oh-my-agent, the founders who chose it in 모두의 창업); never invent customer cases.
- Don't add a reduced-motion switch, a static fallback or a lite page; tune
  cost instead (phones: pixel ratio 1.5, 13.7k sea points, no MSAA).
- Keep the four leaf outlines intact. As the mark sinks, it darkens and
  fades across a moving waterline.
- Don't put inline `opacity:0` on server-rendered content in `main`;
  entrances are CSS animations, reveals start after hydration.
- Don't load web fonts.
- Don't add `overflow: hidden` around sticky sections (use `overflow: clip`).

## 8. Responsive Behavior

- Checked widths: 1440x900, 390x844 (phone, touch).
- Header: inline menu from 1280px, menu dialog below.
- Hero: text left and clover right on wide screens; on portrait screens the text
  sits over the sky and the clover low in the frame, clear of the buttons.
- oh-my-agent story: the narrative column shows from 1024px; phones keep the
  panel; the numbered rail shows the step.
- Solutions stack: panels pin under the header; a panel taller than the screen
  pins once its foot is visible, so its link is reachable.
- Charts: 4 columns from 1024px, 2 columns below.
- Back-to-top hides while a product link or CTA (`data-form-actions`) is under it.

## 9. Agent Prompt Guide

### Quick Color Reference

- Light ground `--color-bg` #fafaf7, alt `--color-bg-soft` #e8f0e4, text
  `--color-fg` #1f2a26, muted `--color-fg-muted` #5c6660, headings and
  primary `--color-primary` #0f4c3a.
- Dark ground `--color-abyss` #04140f, cards `--color-deep` #0a2a20, raised
  `--color-deep-raised` #0f3528, rules `--color-deep-line` #1d4a3a, text
  `--color-on-dark` #eef4ec, muted `--color-on-dark-muted` #9fb8ab, accent and
  primary action `--color-glow` #b8e986.

### Example Component Prompts

- "Add a figure to the numbers section": add an entry to `SITE_FIGURES` with
  its value, link and whether it is external, and a `numbers.items` entry
  (label, source with date) in ko, en and ja. Only a value you can cite from a
  public source.
- "Add a product": add it to `lib/solutions.ts` with icon and screenshot,
  generate AVIF variants with `bun run generate:images`, add
  `solutions.items` copy in three languages. The stack, orbit, ticker and
  product count follow automatically.
- "Add a section": `section` with an `id`, `wrap`, `h2.display-2` (no
  eyebrow label above it), ground from section 2 alternating with its
  neighbours; add it to `NAV_GROUPS` only if it belongs in the menu.

### Iteration Guide

- Keep `tests/seo.test.mjs` and `tests/performance.test.mjs` contracts: one
  h1 with both dictionary lines, product guide and business rows in the HTML,
  the hero poster inline (data URI, under 10 KB, `fetchpriority="high"`),
  initial JavaScript under 265 KB gzip (three.js and Lenis load with
  `import()`), responsive screenshots as `<picture>`.
- Copy lives in `lib/i18n/dictionary-{ko,en,ja}.ts`; Korean service names stay
  as the site writes them.
- After a visual change, look at 1440x900 and 390x844 in a real browser,
  including the pinned sections mid-scroll.
