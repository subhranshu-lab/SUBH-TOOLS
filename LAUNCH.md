# Launch guide

Use this after the first successful Cloudflare Pages build. The project is a
static export: `npm run build` writes HTML and assets to `out/`. Cloudflare
rebuilds the export after a push to the production branch.

## 1. Connect a custom domain

1. Choose one canonical hostname, for example `tools.example.in` or
   `www.example.in`. Use this exact HTTPS origin for `NEXT_PUBLIC_SITE_URL`.
2. In Cloudflare, open **Workers & Pages** > **subh-tools** > **Custom domains**
   > **Set up a domain**.
3. Enter the chosen hostname and select **Continue** > **Activate domain**.
4. For an apex domain such as `example.in`, first add `example.in` as a Cloudflare
   zone and set the domain registrar's nameservers to the two nameservers
   Cloudflare displays. The apex domain must be on the same Cloudflare account
   as this Pages project.
5. For a subdomain hosted by an external DNS provider, add the Pages custom
   domain in the dashboard first. Then, at that DNS provider, add a `CNAME`
   record whose name is the subdomain (for example `www`) and whose target is
   `<project-name>.pages.dev`. Do not add only the CNAME: the hostname must also
   be attached under **Custom domains** in the Pages project.
6. Wait until the custom domain shows active in Pages. Open the HTTPS URL and
   check the home page, `/sitemap.xml`, `/robots.txt`, and `/ads.txt`.
7. In **Workers & Pages** > **subh-tools** > **Settings** > **Variables and
   Secrets**, set the Production `NEXT_PUBLIC_SITE_URL` to the chosen canonical
   origin, such as `https://www.example.in`.
8. Rebuild from **Deployments** > latest production deployment > **Retry
   deployment**. If Retry is unavailable, push a new commit to `main`. Confirm
   the rebuilt HTML canonical tags and sitemap all use the chosen hostname.

If you attach both the apex and `www`, choose one as canonical and add a
Cloudflare Redirect Rule to send the other hostname to it. Do not list both
hostnames as canonical URLs.

References: [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) and [Pages build variables](https://developers.cloudflare.com/pages/configuration/build-configuration/).

## 2. Add the site to Google Search Console

Do this after the custom-domain build is live and the sitemap uses the final
canonical hostname.

1. Open [Google Search Console](https://search.google.com/search-console/) and
   sign in to the Google account that will manage the property.
2. Open the property selector and choose **+ Add property**.
3. Choose **Domain**. Enter the domain only, for example `example.in`—do not
   include `https://`, `www`, or a path—then select **Continue**.
4. Copy the DNS TXT value Google gives you.
5. In Cloudflare, open the `example.in` zone > **DNS** > **Records** > **Add
   record**. Choose **TXT**, set **Name** to `@`, paste Google's value into
   **Content**, leave **TTL** as **Auto**, and select **Save**.
6. Return to Search Console and select **Verify**. If verification is not ready,
   leave the TXT record in place and try again after DNS has updated.
7. In Search Console, select the new property. Open **Indexing** > **Sitemaps**.
8. Under **Add a new sitemap**, enter `sitemap.xml` and select **Submit**. The
   full URL should be `https://<canonical-domain>/sitemap.xml`.
9. Reopen **Indexing** > **Sitemaps** later and check the status and any parsing
   errors. Sitemap submission is a discovery hint; it does not guarantee that
   Google indexes every URL.

References: [Add a Search Console property](https://support.google.com/webmasters/answer/34592) and [the Sitemaps report](https://support.google.com/webmasters/answer/7451001).

## 3. Verify exam specifications before publishing them as facts

Every current entry in `data/exams.ts` has `isExample: true`. Keep that banner
until all the entry's values have been checked against the current official
exam notification.

For each exam:

1. Open the exam authority's official notification, not a third-party summary.
2. Verify each value the site uses: photo and signature dimensions, file-size
   limits, file formats if specified, PDF limits and document list, age range,
   cutoff date, and any relaxation text.
3. In that exam's object in `data/exams.ts`, update `photo`, `signature`, `pdf`,
   `ageRule`, and `sourceUrl` to match the notice. Put the date you checked the
   notice in `lastChecked` using `YYYY-MM-DD`.
4. Set that exam's `isExample` to `false` only after every displayed value and
   page claim is verified. If a value is missing, unclear, or unverified, leave
   `isExample: true` so the example warning stays visible.
5. Run `npm test`, `npm run typecheck`, and `npm run build`. Review the generated
   exam pages and check their source link and date before pushing to `main`.

An exam entry creates four pages—photo resizer, signature resizer, PDF
compressor, and age calculator—and is automatically added to the sitemap.

## 4. Apply for AdSense and configure ads

The 15–20 useful-page goal is Subh Tools' readiness target, not a page-count
approval rule published by Google. The six current exam entries are explicitly
examples; placeholder pages should not be counted as finished useful content.
Google reviews whether the site has original, useful content and clear
navigation, and approval is not guaranteed.

**Account age:** Google requires an AdSense applicant to be at least 18. If the
site owner is under 18, a parent or guardian must apply and manage the AdSense
account using their own Google account.

After the site has at least 15–20 complete, useful pages and the account owner
has checked the current AdSense policies:

1. Sign in at [AdSense](https://adsense.google.com/start/). If creating an
   account, select **Get started**, sign in, enter the canonical site URL,
   complete the account details, and accept the terms as the account holder.
2. In AdSense, open **Sites** > **+ New site**. Enter the canonical hostname
   and select **Save**.
3. Open the new site's verification options and choose **Ads.txt snippet**.
   Copy Google's exact line. In this repo, edit `public/ads.txt`: replace the
   placeholder publisher ID with the copied ID, keeping the line format
   `google.com, pub-<16-digit-id>, DIRECT, f08c47fec0942fa0`.
4. Commit and push the change to `main`. After the Pages deployment succeeds,
   open `https://<canonical-domain>/ads.txt` and confirm the copied line is
   visible at the site root.
5. Return to AdSense, select the site's verification checkbox, choose
   **Verify**, then choose **Request review**. Check **Sites** for the review
   status and wait until the site is marked **Ready** before enabling ads.
6. To create the two display units, open **Ads** > **By ad unit** > **Display
   ads**, give each unit a clear name (Banner and Rectangle), leave **Responsive**
   selected, and select **Save and get code**. Record each unit's slot ID.
7. For the article unit, open **Ads** > **By ad unit** > **In-article ads**,
   name the unit, configure its style, and select **Save and get code**. Record
   its slot ID.
8. In Cloudflare, open **Workers & Pages** > **subh-tools** > **Settings** >
   **Variables and Secrets**. Under **Production**, set:

   - `NEXT_PUBLIC_ADSENSE_CLIENT` to `ca-pub-<publisher-digits>` (the script
     client value includes `ca-`).
   - `NEXT_PUBLIC_ADSENSE_BANNER_SLOT` to the Banner unit's slot ID.
   - `NEXT_PUBLIC_ADSENSE_RECTANGLE_SLOT` to the Rectangle unit's slot ID.
   - `NEXT_PUBLIC_ADSENSE_IN_ARTICLE_SLOT` to the In-article unit's slot ID.

9. Save the variables, then retry the latest production deployment or push a
   new commit to `main`. These public variables are embedded during the build.
   The AdSense script remains consent-gated; keep the site's consent settings
   and privacy page accurate.
10. Recheck `https://<canonical-domain>/ads.txt` and the AdSense **Sites** status
    after Google recrawls it. AdSense may take a few days to reflect ads.txt
    changes.

References: [AdSense site review and verification](https://support.google.com/adsense/answer/12169212), [ads.txt setup](https://support.google.com/adsense/answer/12171612), [publisher ID format](https://support.google.com/adsense/answer/9785052), and [creating display ad units](https://support.google.com/adsense/answer/9274025).

## 5. Weekly publishing routine

1. Select five exams whose current official notices are available.
2. Add five exam entries to `data/exams.ts`, initially keeping
   `isExample: true` until every value is checked. Record the official source
   URL and the date checked for each entry.
3. Verify each entry's size, format, PDF, age, cutoff, and relaxation details
   against the official notice. Set `isExample: false` only for fully verified
   entries. Each completed entry generates four exam-tool pages.
4. Run `npm test`, `npm run typecheck`, and `npm run build`. Open the generated
   pages locally and check the official links, dates, and values.
5. Commit and push the finished changes to `main`; wait for the Pages deployment
   to show **Success**.
6. In Search Console, open **Indexing** > **Pages** and **Sitemaps**. Review
   indexing and sitemap errors, inspect the affected URLs, fix the source issue,
   and push a correction if needed.

References: [Cloudflare Pages Git deployments](https://developers.cloudflare.com/pages/configuration/git-integration/) and [Search Console sitemap monitoring](https://support.google.com/webmasters/answer/7451001).
