import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resizeToSpec } from "./image";

describe("resizeToSpec", () => {
  let canvas: HTMLCanvasElement;
  let encodedSize: (quality: number) => number;

  beforeEach(() => {
    encodedSize = (quality) => Math.ceil(quality * 100_000);
    const context = {
      canvas: { width: 0, height: 0 },
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(4) })),
      putImageData: vi.fn(),
      fillStyle: "#ffffff",
    } as unknown as CanvasRenderingContext2D;

    canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn(
        (
          callback: BlobCallback,
          _type?: string,
          quality = 0.92,
        ) => {
          const bytes = new Uint8Array(encodedSize(quality));
          callback(new Blob([bytes], { type: "image/jpeg" }));
        },
      ),
    } as unknown as HTMLCanvasElement;

    vi.stubGlobal("document", {
      createElement: vi.fn(() => canvas),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the highest searched quality that fits the file limit", async () => {
    const result = await resizeToSpec({
      image: { naturalWidth: 1200, naturalHeight: 1600 } as HTMLImageElement,
      width: 200,
      height: 230,
      fit: "cover",
      maxKB: 50,
    });

    expect(result.fits).toBe(true);
    expect(result.blob.size).toBeLessThanOrEqual(50 * 1024);
    expect(result.quality).toBeGreaterThan(0.5);
    expect(result.quality).toBeLessThan(0.52);
    expect(result.widthPx).toBe(200);
    expect(result.heightPx).toBe(230);
    expect(canvas.width).toBe(200);
    expect(canvas.height).toBe(230);
  });

  it("reports when even minimum quality exceeds the file limit", async () => {
    encodedSize = () => 60_000;

    const result = await resizeToSpec({
      image: { naturalWidth: 1200, naturalHeight: 1600 } as HTMLImageElement,
      width: 200,
      height: 230,
      fit: "cover",
      maxKB: 50,
    });

    expect(result.fits).toBe(false);
    expect(result.quality).toBe(0.05);
    expect(result.blob.size).toBe(60_000);
  });
});
