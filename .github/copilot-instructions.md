# Copilot instructions: Subh Tools

This file guides all work in this repository. Work arrives as numbered
phases. Do ONLY the phase you are asked to do, nothing from later phases.

GOAL
A fast, mobile-first website with free tools that Indian students use when
filling government exam and job application forms (SSC, UPSC, banks,
railways, NEET, JEE, state exams). Income comes from Google AdSense and, later,
affiliate links. Traffic comes from SEO, so every exam-specific need gets its
own page.

HARD RULES
1. All file processing happens in the user's browser. Never upload user files
   to any server. No backend, no database, no user accounts. The site must
   work as a fully static site.
2. Stack: Next.js (App Router) + TypeScript + Tailwind CSS, using static
   export (output: "export"). Hosting target: Cloudflare Pages (free).
3. Libraries (use these, do not hand-write replacements):
   - browser-image-compression or Canvas API for images
   - pdf-lib for merging and building PDFs
   - pdfjs-dist for reading/rendering PDF pages
4. Mobile first. Most users are on cheap Android phones on slow networks.
   Keep JavaScript small, lazy-load heavy libraries (pdf-lib, pdfjs) only on
   the pages that need them, and target Lighthouse 90+ on mobile.
5. Accessibility: semantic HTML, labels on every input, visible keyboard
   focus, sufficient contrast, works with the OS dark/light setting.
6. Privacy: no analytics that track individuals, no cookies except what
   AdSense needs after consent. Show a clear "Your files never leave your
   device" message on every tool page.
7. Never invent exam rules. All exam photo/signature/PDF size specs live in
   ONE data file (data/exams.ts). Every entry has a `sourceUrl` and a
   `lastChecked` date. Leave the real values for me to fill from official
   notifications. Put clearly marked EXAMPLE values in so the app works, and
   add a visible note on pages: "Always confirm sizes in your official exam
   notification."
8. Never use government logos, emblems or names in a way that looks like an
   official site. We are an independent helper tool. Footer disclaimer on all
   pages: "Subh Tools is not affiliated with any government body."
9. Copy writing: plain, short sentences, Indian English, no hype. Use the
   user's words ("Resize photo to 20KB"), not technical jargon.
10. Code quality: strict TypeScript, small components, no unused code, comments
    only where logic is non-obvious. Add a README section after each phase.

DESIGN DIRECTION
Reference: design-reference/index.html in this repo is the approved visual
demo. Match its look and feel. Open it in a browser and copy its spacing,
type scale, colours and motion. Do not redesign it.

Mood: minimal, calm, premium. Warm beige and sand with soft sage green. Lots
of space. Few things on screen. It must not look AI-generated or template-made.

Palette (CSS variables, expose to Tailwind):
- Light: bg #F3EDE2, bg2 (deeper sand band) #EAE1D0, surface #FBF8F1,
  ink #2E2923, muted #7B7064, line #DDD2BF, sage #C9D4BC, sage-ink #3D4A36,
  rose (error bg) #F1DAD6 with text #7A3B36, sand (warning bg) #F0E3BE with
  text #6E5A22. Primary button: background ink #2E2923, text #FBF8F1.
- Dark (warm espresso): bg #1E1A16, bg2 #252019, surface #2B2520,
  ink #F1E9DC, muted #A79B8B, line #3D352D, sage #4A5843, sage-ink #D8E4CC,
  rose #4A2B28 / #F0C2BC, sand #4A3F20 / #EBD89A. Primary button inverts.
- Only these colours. No blue, purple, neon or gradients.

Fonts (next/font):
- Headings: "Cormorant Garamond" 500/600 and italic 500. Used big, with tight
  letter-spacing (-0.02em). Page titles clamp(46px, 7.4vw, 88px) on home,
  clamp(34px, 4.6vw, 52px) for section titles.
- Body and UI: "Hanken Grotesk" 400/500/600 at 16px, line-height 1.6.
- Use tabular numbers for file sizes. Do not use Inter, Poppins, Space
  Grotesk or Fraunces.

Shape and spacing:
- Pill buttons and chips (999px radius). Cards 26-28px radius. Fields 12px.
- 1px warm "line" borders, very soft shadows only on the hero card
  (0 30px 60px -38px rgba(70,50,20,.45)).
- Big vertical rhythm: 72px between sections, alternating bg and bg2 bands.
- Content width 1080px with a 16px minimum side gutter.

Dynamic behaviour (keep subtle, smooth, and respect prefers-reduced-motion):
- Home hero: the highlighted word in the headline rotates (photo, signature,
  PDF, passport photo) with a small slide-in. A hero card loops a sample
  photo shrinking from 3.2 MB to under the 50 KB limit: the number counts
  down, the pixel size changes, a bar fills, and the label flips from
  "Too large" to "Fits 50 KB". In reduced-motion mode show the final state.
- Tools switch in place in one workspace using a pill segmented control with
  a sliding highlight. No page reload between tools.
- Numbers tween when values change. Progress bar shows size against limit.
- Exam buttons load that exam's sizes, scroll to the tool, and show a toast.
- Buttons and chips lift 2px on hover. Toasts slide up from the bottom.
- No parallax, no scroll-jacking, no confetti, no autoplay sound.

Things to AVOID (these make a site look AI-made):
- Gradient backgrounds, gradient text, glowing blobs, sparkles.
- Emoji or icon-in-a-circle section markers, three-feature-card rows,
  testimonials, fake statistics.
- Hype words ("revolutionize", "seamless", "unlock", "powerful", "all-in-one"),
  em-dash asides and "Not X, but Y" sentences. Write plain, specific copy.
- Stock illustrations and generic icon packs.

Behaviour:
- Show results live as the user changes settings.

PROJECT STRUCTURE TO FOLLOW
app/
  layout.tsx, page.tsx (home)
  tools/<tool>/page.tsx          generic tool pages
  exams/[exam]/[tool]/page.tsx   exam-specific programmatic pages
  about, contact, privacy-policy, terms, disclaimer
components/ (ui, tools, ads, layout)
lib/ (image.ts, pdf.ts, age.ts, seo.ts)
data/exams.ts, data/tools.ts
public/ (robots.txt, ads.txt placeholder)

WORKFLOW RULES
- After each phase: run `npm run lint`, `npm run typecheck` and
  `npm run build` (and `npm test` once tests exist). Fix every failure before
  finishing. Then give a short summary: files created or changed, how to run
  and test it, and decisions you made. Stop. Do not start the next phase.
- If something in a phase is unclear, make the simplest reasonable choice and
  note it in your final summary. Do not stop to ask questions.
- Do not add features I did not ask for.

DEFINITION OF DONE (every phase)
- Lint, typecheck and build pass with no errors or warnings you introduced.
- The "Done when" list in the phase is met.
- No leftover console.log, TODO without a reason, or unused files.
- README updated for the phase.
