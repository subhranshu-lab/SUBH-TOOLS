# Subh Tools

Free, browser-based tools for Indian exam and job application forms.

## Requirements

- Node.js 20.9 or later
- npm

## Run locally

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Check the project

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The production build is a static export in `out/`, ready for Cloudflare Pages.
The root `.nvmrc` pins Node.js `22.23.4`; `package.json` declares the minimum
supported Node.js version.

## Phase 0: Project setup

The app uses the Next.js App Router, TypeScript, Tailwind CSS, and static
export. Light and dark colours follow the operating system preference. The
`/exams/example/example` route remains a generic export placeholder until
official exam entries are supplied.

## Phase 1: Site shell and home page

The shared header, footer, page container, tool layout, and ad-slot placeholder
are in `components/`. The home page lists tools from `data/tools.ts`; image
resizers are live, and the other listed tools have placeholder pages.

## Phase 2: Image tools

The photo and signature resizers use the browser Canvas API. Images are never
uploaded. Example size presets are in `data/exams.ts`; replace them with
officially checked values before publishing. The tool routes are generated
from `data/tools.ts`. Run `npm test` for the canvas-mocked JPEG size-fitting
tests.

## Phase 3: PDF tools

PDF merge and compression run in the browser. `pdf-lib` and PDF.js are loaded
only when a PDF tool needs them. Merge supports reordering files and reports
invalid or password-protected PDFs by name. Compression rasterizes pages,
works one page at a time, and is limited to 30 MB and 50 pages. Run `npm test`
for PDF merge ordering and invalid-file tests.

## Phase 4: Passport photo maker

The passport photo maker crops a local image to 35 × 45 mm or 2 × 2 in, adds
copies to 4 × 6 in, 5 × 7 in, or A4 print sheets, and downloads JPEGs with
300 dpi JFIF density metadata. Photos are drawn at dimensions computed from
millimetres and 300 dpi; print at 100% or actual size. Run `npm test` for print
pixel dimensions, sheet bounds, and JPEG density checks.

## Phase 5: Age and small tools

The age calculator uses calendar dates, clamps month anniversaries at month
ends, and compares whole years with the entered limits and optional relaxation.
The image KB converter uses the browser Canvas API; Image to PDF puts each
selected image on a fitted A4 page using `pdf-lib`, loaded only when conversion
starts. Date difference reports elapsed days in either date order. All tools
are listed in `data/tools.ts` and run locally in the browser. Run `npm test` for
date, leap-year, age-limit, and existing image/PDF tests.

## Phase 6: Exam SEO pages

`data/exams.ts` contains six clearly marked example entries. Their sizes and
age rules are placeholders, not official requirements; verify every value
against the linked notification before removing the example banner. Each exam
has static photo, signature, PDF, and age pages with a prefilled tool, unique
guidance, a specification table, four FAQs, structured FAQ/HowTo data,
breadcrumbs, source date, and related links. `app/sitemap.ts` and
`app/robots.ts` generate the sitemap and crawler instructions. Set
`NEXT_PUBLIC_SITE_URL` to the production site origin before publishing so
canonical URLs and the sitemap use the deployed domain; the build fallback is
a reserved `.example` domain.

## Environment

Copy `.env.example` to `.env.local` when setting site or AdSense values. File
processing is intended to run in the user's browser; never add server-side file
uploads.

## Phase 7: Trust pages and advertising

The About, Contact, Privacy Policy, Terms, and Disclaimer pages explain the
site's purpose, browser-only file handling, example exam values, and
independent status. The contact form does not send or store its fields; it
shows the configured email address. Set `NEXT_PUBLIC_CONTACT_EMAIL` to a
monitored address before publishing. Until then, the site labels the example
address as a placeholder.

Ad locations stay as placeholders unless all required AdSense settings are
present. Configure `NEXT_PUBLIC_ADSENSE_CLIENT` and the banner, rectangle, and
in-article slot IDs in `.env.local` to enable ad units. Visitors must accept
ads before the AdSense script is loaded. Their choice is stored in browser
local storage and can be changed through “Ad choices” in the footer. Leaving
the client ID empty keeps the site on placeholders and does not load the
AdSense script. Set `NEXT_PUBLIC_SITE_URL` to the production origin as
documented above.

`NEXT_PUBLIC_*` values are embedded in the static files when `npm run build`
runs. Set them in `.env.local` for local builds and in the Cloudflare Pages
build environment before each production build. Changing a Cloudflare value
does not update an already-built export; build and deploy again.

## Cloudflare Pages setup

This is a Next.js static export. Use Cloudflare Pages' Git integration, with
`npm run build` as the build command and `out` as the output directory. The
build script selects Webpack explicitly. The site uses system font stacks, so a
clean production build does not need to fetch fonts from Google.
`public/_headers` is copied to the export and applies security headers,
revalidation for pages, one-year immutable caching for hashed Next.js assets,
and `noindex` to the generated `pages.dev` hostname. The current routes do not
need a `_redirects` file.

### 1. Push the project to GitHub

Cloudflare Pages needs a GitHub or GitLab repository for automatic deployments.
If this project is not already in a Git repository:

1. Sign in to GitHub and select **+** > **New repository**.
2. Enter `subh-tools` as the repository name. Choose Public or Private, leave
   “Add a README”, `.gitignore`, and license unchecked, then select **Create
   repository**.
3. In a terminal opened at this project folder, run the following commands,
   replacing `<GITHUB-USER>` with the GitHub account or organization name:

   ```bash
   git init
   git add .
   git commit -m "Prepare Subh Tools for Cloudflare Pages"
   git branch -M main
   git remote add origin https://github.com/<GITHUB-USER>/subh-tools.git
   git push -u origin main
   ```

If the project already has a GitHub or GitLab remote, commit and push the
current branch instead. Do not initialize a second repository.

### 2. Create the Pages project

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/).
2. Open **Workers & Pages** and select **Create application**.
3. Select **Pages** > **Connect to Git** (the import option may be labelled
   **Import an existing Git repository**).
4. Choose GitHub or GitLab. If asked, select **Install & Authorize** and grant
   Pages access to the `subh-tools` repository.
5. Select the repository and choose **Begin setup**.
6. In **Set up builds and deployments**, enter:

   | Setting | Value |
   |---|---|
   | Project name | A lowercase name such as `subh-tools` |
   | Production branch | `main` |
   | Framework preset | `Next.js (Static HTML Export)` |
   | Build command | `npm run build` |
   | Build output directory | `out` |
   | Root directory | Leave the default for this repository-root project |

7. Select **Save and Deploy**. Wait for the deployment stage to show **Success**,
   then open the generated `*.pages.dev` URL and check that the home page loads.

### 3. Set production build variables

After the Pages project exists, set its build variables before the next
production build:

1. Open **Workers & Pages** > **subh-tools** > **Settings** > **Variables and
   Secrets**.
2. Under the **Production** environment, select **Add variable** for each value
   below. Use the real HTTPS site origin and monitored contact address. Keep
   AdSense values blank until the site is approved and the ad units exist.

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://<your-canonical-domain>`; no path or trailing slash is needed |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | The inbox that will answer exam-size reports |
   | `NEXT_PUBLIC_ADSENSE_CLIENT` | Blank before approval; later `ca-pub-<publisher-digits>` |
   | `NEXT_PUBLIC_ADSENSE_BANNER_SLOT` | Blank before approval; later the banner ad unit ID |
   | `NEXT_PUBLIC_ADSENSE_RECTANGLE_SLOT` | Blank before approval; later the rectangle ad unit ID |
   | `NEXT_PUBLIC_ADSENSE_IN_ARTICLE_SLOT` | Blank before approval; later the in-article ad unit ID |

3. Select **Save** after each variable. If you have not connected the custom
   domain yet, you can temporarily use `https://<project-name>.pages.dev` for
   `NEXT_PUBLIC_SITE_URL`; replace it with the final domain and rebuild before
   submitting the sitemap.
4. Open **Deployments**, select the latest production deployment, and choose
   **Retry deployment** so the export is rebuilt with the saved variables. If
   the dashboard does not offer that action, push a new commit to `main` to
   start the next Git-integrated build.
5. When the build succeeds, check the canonical tag on a page and open
   `https://<your-canonical-domain>/sitemap.xml` and
   `https://<your-canonical-domain>/robots.txt`.

`NEXT_PUBLIC_*` values are public and are frozen into the export during the
build. Do not put passwords, API secrets, or private tokens in these variables.
Changing them requires another production build. See [LAUNCH.md](LAUNCH.md) for
the custom-domain, Search Console, exam-review, and AdSense steps.

Cloudflare Pages setup references: [static Next.js export](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/), [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), [build image and Node.js version files](https://developers.cloudflare.com/pages/configuration/build-image/), and [custom headers](https://developers.cloudflare.com/pages/configuration/headers/).
