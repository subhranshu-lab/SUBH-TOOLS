import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { mergePdfs } from "./pdf";

async function createPdf(name: string, width: number): Promise<File> {
  const document = await PDFDocument.create();
  document.addPage([width, width]);
  const bytes = await document.save();
  const fileBytes = new Uint8Array(bytes.byteLength);
  fileBytes.set(bytes);
  return new File([fileBytes.buffer], name, { type: "application/pdf" });
}

describe("mergePdfs", () => {
  it("keeps the input order when copying pages", async () => {
    const files = await Promise.all([
      createPdf("first.pdf", 100),
      createPdf("second.pdf", 200),
      createPdf("third.pdf", 300),
    ]);

    const result = await mergePdfs(
      files.map((file, index) => ({
        id: String(index),
        file,
        pageCount: 1,
      })),
    );
    const merged = await PDFDocument.load(await result.blob.arrayBuffer());

    expect(result.pageCount).toBe(3);
    expect(merged.getPages().map((page) => page.getWidth())).toEqual([
      100, 200, 300,
    ]);
  });

  it("skips invalid PDFs and reports the file name", async () => {
    const validFile = await createPdf("valid.pdf", 100);
    const invalidFile = new File(["not a PDF"], "broken.pdf", {
      type: "application/pdf",
    });

    const result = await mergePdfs([
      { id: "valid", file: validFile, pageCount: 1 },
      { id: "broken", file: invalidFile, pageCount: 1 },
    ]);

    expect(result.pageCount).toBe(1);
    expect(result.skipped).toEqual([
      { name: "broken.pdf", message: "This PDF is invalid or damaged." },
    ]);
  });
});
