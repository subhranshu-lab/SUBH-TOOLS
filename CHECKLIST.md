# Pre-launch checklist

## Release build and pages

- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:e2e`.
- [ ] Run Lighthouse in mobile mode on `/`, `/tools/photo-resizer`, and `/exams/ssc-cgl/photo-resizer`; confirm Performance, Accessibility, Best Practices, and SEO are each at least 90.
- [ ] Check every tool and exam route returns a page, with its title, description, breadcrumbs, and footer links.
- [ ] Confirm the published site has the intended `NEXT_PUBLIC_ADSENSE_CLIENT`, or leave it empty to show placeholders only. Verify ad loading follows the saved consent choice.

## Keyboard and responsive checks

- [ ] Use only the keyboard to reach each link, input, toggle, file picker, preset, crop control, and download action. Confirm focus is visible and Tab/Shift+Tab can leave each widget.
- [ ] Check the home page, a tool page, and an exam page at 360, 390, 768, and 1280 px. Confirm there is no horizontal scrolling, clipped text, or undersized touch target.
- [ ] Check at 200% zoom and with a screen reader; labels, error messages, status updates, and page headings should remain understandable.

## File handling and outputs

- [ ] Try a 6 MB photo and a 12 MB PDF. Confirm the tool completes and remains responsive.
- [ ] Try a corrupted PDF and a non-image file renamed with an image extension. Confirm each produces a clear error and the rest of the page still works.
- [ ] Confirm generated photo downloads stay within the selected size limit and PDF merges download as readable PDFs.
- [ ] Verify processing stays in the browser and file contents are not sent to a server.

## Trust and production settings

- [ ] Review the About, Contact, Privacy Policy, Terms, and Disclaimer pages and confirm the contact email environment variable is configured.
- [ ] Confirm `public/ads.txt` and the contact email are correct for production.
- [ ] Recheck official exam notifications and source links before publishing any exam size or age example.
