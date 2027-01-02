import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile, stat } from "node:fs/promises";

const JPEG_BASE64 =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABAf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPxB//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPxB//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxB//9k=";

async function makeJpegFile(sizeBytes: number): Promise<Buffer> {
  const base = Buffer.from(JPEG_BASE64, "base64");
  return Buffer.concat([base, Buffer.alloc(sizeBytes - base.length, 0)]);
}

async function makePdfFile(sizeBytes: number): Promise<Buffer> {
  const document = await PDFDocument.create();
  document.addPage([300, 300]);
  const validPdf = Buffer.from(await document.save());
  return Buffer.concat([validPdf, Buffer.alloc(sizeBytes - validPdf.length, 0)]);
}

async function expectNoHorizontalOverflow(page: Page, width: number) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.viewport).toBe(width);
  expect(dimensions.content, `page content overflowed at ${width}px`).toBeLessThanOrEqual(width);

  const clippedText = await page.locator("body *").evaluateAll((elements) =>
    elements
      .filter((element) => {
        const hasOwnText = Array.from(element.childNodes).some(
          (node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()),
        );
        if (!hasOwnText) return false;
        const style = getComputedStyle(element);
        const clipsX = style.overflowX === "hidden" || style.overflowX === "clip";
        const clipsY = style.overflowY === "hidden" || style.overflowY === "clip";
        return (
          (clipsX && element.scrollWidth > element.clientWidth + 1) ||
          (clipsY && element.scrollHeight > element.clientHeight + 1)
        );
      })
      .map((element) => element.textContent?.trim().slice(0, 80)),
  );
  expect(clippedText, `text was clipped at ${width}px`).toEqual([]);
}

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /fit the form/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Footer navigation" })).toBeVisible();
});

test("install app shows browser-specific instructions and supports dismissal", async ({ page }) => {
  const browserCases = [
    {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      instructions: "Tap the Share button, then Add to Home Screen.",
    },
    {
      userAgent:
        "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
      instructions:
        "Open the browser menu (three dots), then tap Install app or Add to Home screen.",
    },
    {
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
      instructions: "Open your browser menu and look for Install or Add to Home Screen.",
    },
  ];

  await page.goto("/");
  const installButton = page.getByRole("button", { name: "Install app" });
  const instructions = page.locator("#install-app-instructions");
  await expect(installButton).toBeVisible();

  for (const browserCase of browserCases) {
    await page.evaluate((userAgent) => {
      Object.defineProperty(navigator, "userAgent", { configurable: true, value: userAgent });
    }, browserCase.userAgent);

    await installButton.click();
    await expect(instructions).toHaveText(browserCase.instructions);
    await installButton.click();
    await expect(instructions).toHaveCount(0);

    await installButton.click();
    await expect(instructions).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(instructions).toHaveCount(0);

    await installButton.click();
    await expect(instructions).toBeVisible();
    await page.getByRole("heading", { name: /fit the form/ }).click();
    await expect(instructions).toHaveCount(0);
  }

  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(installButton).toHaveCount(0);
});

test("install app sits beside the hero action and its popover fits mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 850 });
  await page.goto("/");

  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link")).toHaveCount(3);
  await expect(nav.getByRole("button", { name: "Install app" })).toHaveCount(0);

  const tryButton = page.getByRole("link", { name: "Try it now" });
  const installButton = page.getByRole("button", { name: "Install app" });
  const tryBounds = await tryButton.boundingBox();
  const installBounds = await installButton.boundingBox();
  expect(tryBounds).not.toBeNull();
  expect(installBounds).not.toBeNull();
  expect(installBounds!.y).toBe(tryBounds!.y);
  expect(installBounds!.x).toBeGreaterThan(tryBounds!.x);
  expect(installBounds!.height).toBe(tryBounds!.height);

  await installButton.click();
  const popover = page.locator("#install-app-instructions");
  const popoverBounds = await popover.boundingBox();
  expect(popoverBounds).not.toBeNull();
  expect(Math.abs(popoverBounds!.x - installBounds!.x)).toBeLessThan(1);
  expect(popoverBounds!.y).toBeGreaterThanOrEqual(installBounds!.y + installBounds!.height);
  expect(popoverBounds!.x).toBeGreaterThanOrEqual(16);
  expect(popoverBounds!.x + popoverBounds!.width).toBeLessThanOrEqual(384);
});

test("install app uses the browser install prompt when available", async ({ page }) => {
  await page.goto("/");
  const installButton = page.getByRole("button", { name: "Install app" });
  await expect(installButton).toBeVisible();

  const eventWasHandled = await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperty(event, "prompt", {
      value: () => {
        document.documentElement.dataset.installPrompt = "opened";
        return Promise.resolve();
      },
    });
    Object.defineProperty(event, "userChoice", {
      value: Promise.resolve({ outcome: "accepted" }),
    });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(eventWasHandled).toBe(true);

  await installButton.click();
  await expect(page.locator("html")).toHaveAttribute("data-install-prompt", "opened");
  await expect(page.locator("#install-app-instructions")).toHaveCount(0);
});

test("home workspace loads an exam's sizes into the photo tool", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /SSC CGL/ }).click();
  await expect(page.getByRole("heading", { name: /Resize Photo for SSC CGL/ })).toBeVisible();
  await page.getByRole("tab", { name: "Age" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Age");
});

test("photo resizer processes a 6 MB image and downloads within the limit", async ({ page }) => {
  await page.goto("/tools/photo-resizer");
  await expect(page.getByRole("combobox", { name: "Fit" })).toHaveValue("stretch");
  await page.getByRole("button", { name: "Choose image" }).setInputFiles({
    name: "large-photo.jpg",
    mimeType: "image/jpeg",
    buffer: await makeJpegFile(6 * 1024 * 1024),
  });

  await expect(page.getByRole("status").filter({ hasText: "Fits 50 KB" })).toBeVisible({ timeout: 20_000 });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download JPEG" }).click();
  const download = await downloadPromise;
  const outputPath = await download.path();
  expect(outputPath).not.toBeNull();
  expect((await stat(outputPath!)).size).toBeLessThanOrEqual(50 * 1024);
});

test("PDF merge accepts a 12 MB PDF and downloads a PDF", async ({ page }) => {
  await page.goto("/tools/pdf-merge");
  await page.getByLabel("Choose PDFs or drop them here").setInputFiles({
    name: "large.pdf",
    mimeType: "application/pdf",
    buffer: await makePdfFile(12 * 1024 * 1024),
  });
  await expect(page.getByText("large.pdf", { exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Merge PDFs" }).click();
  await expect(page.getByRole("heading", { name: "Merged PDF" })).toBeVisible({ timeout: 20_000 });

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download merged.pdf" }).click();
  const download = await downloadPromise;
  const outputPath = await download.path();
  expect(outputPath).not.toBeNull();
  const bytes = await readFile(outputPath!);
  expect(bytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
});

test("age calculator returns three known results", async ({ page }) => {
  await page.goto("/tools/age-calculator");
  const dates = page.locator('input[type="date"]');
  const result = page.getByRole("region", { name: "Result" });
  const cases = [
    { birth: "2020-02-29", cutoff: "2021-02-28", expected: ["1", "0", "0"] },
    { birth: "2023-01-31", cutoff: "2023-03-01", expected: ["0", "1", "1"] },
    { birth: "2000-06-15", cutoff: "2000-06-15", expected: ["0", "0", "0"] },
  ];

  for (const item of cases) {
    await dates.nth(0).fill(item.birth);
    await dates.nth(1).fill(item.cutoff);
    await expect(result.locator("dd").nth(0)).toHaveText(item.expected[0]);
    await expect(result.locator("dd").nth(1)).toHaveText(item.expected[1]);
    await expect(result.locator("dd").nth(2)).toHaveText(item.expected[2]);
  }
});

test("corrupted PDFs and renamed non-images show friendly errors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/tools/pdf-merge");
  await page.getByLabel("Choose PDFs or drop them here").setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("This is not a PDF file."),
  });
  await expect(page.getByRole("alert").filter({ hasText: "invalid or damaged" })).toBeVisible();

  await page.goto("/tools/photo-resizer");
  await page.getByRole("button", { name: "Choose image" }).setInputFiles({
    name: "notes.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("plain text, renamed as an image"),
  });
  await expect(page.getByRole("alert").filter({ hasText: "This image could not be opened" })).toBeVisible();
  await page
    .getByLabel("Load an exam's sizes (examples)")
    .selectOption({ label: "100 × 120 px · 20 KB (example)" });
  await expect(page.getByRole("spinbutton", { name: "Width px" })).toHaveValue("100");
  await expect(page.getByRole("heading", { name: "Resize photo" })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("home, tool, and exam pages fit requested widths with usable touch targets", async ({ page }) => {
  for (const route of ["/", "/tools/photo-resizer", "/exams/ssc-cgl/photo-resizer"]) {
    await page.goto(route);
    for (const width of [360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoHorizontalOverflow(page, width);

      const undersized = await page.locator(
        "a[href], button, input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]), select, textarea, label:has(input[type=file]), label:has(input[type=checkbox]), label:has(input[type=radio])",
      ).evaluateAll((elements) =>
        elements
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
          })
          .map((element) => ({ text: element.textContent?.trim(), tag: element.tagName, rect: element.getBoundingClientRect().toJSON() })),
      );
      expect(undersized, `${route} has touch targets below 44px at ${width}px`).toEqual([]);
    }
  }
});

test("all page controls are reachable with visible keyboard focus and no traps", async ({ page }) => {
  const routes = [
    "/",
    "/tools/photo-resizer",
    "/tools/signature-resizer",
    "/tools/pdf-merge",
    "/tools/pdf-compress",
    "/tools/passport-photo-maker",
    "/tools/age-calculator",
    "/tools/image-kb-converter",
    "/tools/image-to-pdf",
    "/tools/date-difference",
    "/exams/ssc-cgl/photo-resizer",
  ];
  const focusableSelector =
    "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();

    if (route === "/" || route.endsWith("/photo-resizer") || route.endsWith("/signature-resizer")) {
      await expect(page.getByRole("button", { name: "Download JPEG" })).toBeEnabled();
    }

    if (route.endsWith("/photo-resizer") || route.endsWith("/signature-resizer")) {
      await expect(page.getByRole("status").filter({ hasText: "Fits" }).first()).toBeVisible();
    }
    if (route.includes("photo-resizer")) {
      await page.getByRole("combobox", { name: "Fit" }).selectOption("cover");
      await expect(
        page.getByRole("img", { name: "Crop preview. Drag to reposition, or focus and use the arrow keys." }),
      ).toBeVisible();
    }
    if (route === "/tools/pdf-merge") {
      await page.getByLabel("Choose PDFs or drop them here").setInputFiles([
        { name: "first.pdf", mimeType: "application/pdf", buffer: await makePdfFile(1024) },
        { name: "second.pdf", mimeType: "application/pdf", buffer: await makePdfFile(1024) },
      ]);
      await expect(page.getByText("second.pdf", { exact: true })).toBeVisible();
    }
    if (route === "/tools/image-to-pdf") {
      await page.getByLabel(/Choose one or more images/).setInputFiles({
        name: "keyboard-photo.jpg",
        mimeType: "image/jpeg",
        buffer: await makeJpegFile(1024),
      });
      await expect(page.getByText("keyboard-photo.jpg", { exact: true })).toBeVisible();
    }

    const focusableTargets = await page.locator(focusableSelector).evaluateAll((elements) =>
      elements.flatMap((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden" || rect.width <= 0 || rect.height <= 0) return [];
        return [{
          index: 0,
          tag: element.tagName,
          label: element.getAttribute("aria-label") || element.textContent?.trim() || element.getAttribute("type"),
        }];
      }),
    );
    focusableTargets.forEach((target, index) => { target.index = index; });
    const expectedFocusables = focusableTargets.length;
    await page.keyboard.press("Tab");
    const visited = new Set<number>();
    let focusedCropCanvas = false;
    let leftCropCanvas = false;
    let previousWasCanvas = false;

    // Native date inputs can spend several Tab presses moving between their
    // internal date segments before focus reaches the next DOM control.
    for (let index = 0; index < expectedFocusables * 3 + 3; index += 1) {
      const active = await page.evaluate(() => {
        const element = document.activeElement;
        if (!(element instanceof HTMLElement)) return null;
        const selector = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
        const focusables = Array.from(document.querySelectorAll(selector)).filter((candidate) => {
          const rect = candidate.getBoundingClientRect();
          const style = getComputedStyle(candidate);
          return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
        });
        const outline = getComputedStyle(element).outlineStyle;
      const outlineWidth = getComputedStyle(element).outlineWidth;
      const outlineColor = getComputedStyle(element).outlineColor;
        const parentOutline = element.parentElement
          ? getComputedStyle(element.parentElement).outlineStyle
          : "none";
        return {
          index: focusables.indexOf(element),
          tag: element.tagName,
          text: (element.getAttribute("aria-label") || element.textContent || element.getAttribute("type") || "").trim().slice(0, 80),
          outline: outline !== "none" || parentOutline !== "none",
        focusVisible: element.matches(":focus-visible"),
        focusStyle: `${outline} ${outlineWidth} ${outlineColor}; parent ${parentOutline}`,
          canvas: element.tagName === "CANVAS",
        };
      });
      if (!active) break;
      if (active.tag === "BODY") {
        await page.keyboard.press("Tab");
        continue;
      }
      visited.add(active.index);
      focusedCropCanvas ||= active.canvas;
      if (previousWasCanvas) {
        expect(active.canvas, `${route}: Tab should leave the crop canvas`).toBe(false);
        leftCropCanvas = true;
      }
      expect(active.outline, `${route}: missing visible focus on ${active.tag} ${active.text} (${active.focusVisible}; ${active.focusStyle})`).toBe(true);
      previousWasCanvas = active.canvas;
      await page.keyboard.press("Tab");
    }

    const missedTargets = focusableTargets.filter((target) => !visited.has(target.index));
    expect(visited.size, `${route}: not all focusable controls were reachable: ${JSON.stringify(missedTargets)}`).toBe(expectedFocusables);
    if (route.includes("photo-resizer")) {
      expect(focusedCropCanvas).toBe(true);
      expect(leftCropCanvas).toBe(true);
    }
  }
});
