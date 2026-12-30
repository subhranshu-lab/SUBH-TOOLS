import { describe, expect, it } from "vitest";
import {
  calculateSheetLayout,
  getPhotoPixelSize,
  PHOTO_SIZE_PRESETS,
  PRINT_SHEET_PRESETS,
  addJfifDensity,
  canvasToPrintJpeg,
} from "./passportPhoto";

describe("passport photo print layout", () => {
  it("uses 300 dpi pixel dimensions for the requested photo and sheet sizes", () => {
    const photo = getPhotoPixelSize(PHOTO_SIZE_PRESETS[0]);
    const sheet = calculateSheetLayout(PRINT_SHEET_PRESETS[1], photo);

    expect(photo).toEqual({ width: 413, height: 531 });
    expect(sheet.sheet).toEqual({ width: 1500, height: 2100 });
    expect(sheet.copies).toBe(9);
  });

  it("keeps all photo bounds inside each supported sheet", () => {
    for (const sheetPreset of PRINT_SHEET_PRESETS) {
      for (const photoPreset of PHOTO_SIZE_PRESETS) {
        const layout = calculateSheetLayout(
          sheetPreset,
          getPhotoPixelSize(photoPreset),
        );

        for (const position of layout.positions) {
          expect(position.x).toBeGreaterThanOrEqual(0);
          expect(position.y).toBeGreaterThanOrEqual(0);
          expect(position.x + layout.photo.width).toBeLessThanOrEqual(
            layout.sheet.width,
          );
          expect(position.y + layout.photo.height).toBeLessThanOrEqual(
            layout.sheet.height,
          );
        }
      }
    }
  });
});

describe("addJfifDensity", () => {
  it("adds 300 dpi JFIF metadata to a JPEG without a density segment", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const result = addJfifDensity(jpeg);

    expect(Array.from(result.slice(2, 4))).toEqual([0xff, 0xe0]);
    expect(result[13]).toBe(1);
    expect(Array.from(result.slice(14, 18))).toEqual([1, 44, 1, 44]);
    expect(Array.from(result.slice(-2))).toEqual([0xff, 0xd9]);
  });

  it("rejects data that is not a JPEG", () => {
    expect(() => addJfifDensity(new Uint8Array([1, 2, 3]))).toThrow(
      "The JPEG could not be prepared for printing.",
    );
  });

  it("sets the JPEG export to 300 dpi", async () => {
    let qualityUsed: number | undefined;
    const canvas = {
      toBlob: (
        callback: BlobCallback,
        _type?: string,
        quality?: number,
      ) => {
        qualityUsed = quality;
        callback(
          new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], {
            type: "image/jpeg",
          }),
        );
      },
    } as HTMLCanvasElement;

    const blob = await canvasToPrintJpeg(canvas);
    const result = new Uint8Array(await blob.arrayBuffer());

    expect(qualityUsed).toBe(0.92);
    expect(result[13]).toBe(1);
    expect(Array.from(result.slice(14, 18))).toEqual([1, 44, 1, 44]);
  });
});
