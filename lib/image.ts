export type ImageFit = "cover" | "stretch";

export type ImageCrop = {
  x: number;
  y: number;
  zoom: number;
};

export type ResizeToSpecOptions = {
  image: HTMLImageElement;
  width: number;
  height: number;
  fit: ImageFit;
  background?: string;
  maxKB: number;
  crop?: ImageCrop;
  cleanupBackground?: boolean;
};

export type ResizeToSpecResult = {
  blob: Blob;
  quality: number;
  widthPx: number;
  heightPx: number;
  fits: boolean;
};

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MIN_QUALITY = 0.05;
const MAX_QUALITY = 0.95;
const QUALITY_SEARCH_STEPS = 8;

const supportedMimeTypes = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const supportedExtensions = new Set(["jpg", "jpeg", "png", "webp"]);

export function loadImage(file: File): Promise<HTMLImageElement> {
  if (file.size > MAX_FILE_BYTES) {
    return Promise.reject(
      new Error("This file is over 25 MB. Choose a smaller image."),
    );
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = file.type.toLowerCase();
  const hasSupportedType =
    supportedMimeTypes.has(mimeType) ||
    ((!mimeType || mimeType === "application/octet-stream") &&
      supportedExtensions.has(extension));

  if (!hasSupportedType) {
    return Promise.reject(
      new Error("Choose a JPG, PNG, or WebP image."),
    );
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("This image could not be opened. Try another file."));
    };
    image.src = objectUrl;
  });
}

export function drawImageToCanvas(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  fit: ImageFit,
  background = "#ffffff",
  crop: ImageCrop = { x: 0, y: 0, zoom: 1 },
): void {
  context.fillStyle = background || "#ffffff";
  context.fillRect(0, 0, width, height);

  if (fit === "stretch") {
    context.drawImage(image, 0, 0, width, height);
    return;
  }

  const scale =
    Math.max(width / image.naturalWidth, height / image.naturalHeight) *
    Math.max(1, Math.min(crop.zoom, 5));
  const drawnWidth = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  const offsetX = (width - drawnWidth) / 2 + ((width - drawnWidth) / 2) * crop.x;
  const offsetY =
    (height - drawnHeight) / 2 + ((height - drawnHeight) / 2) * crop.y;

  context.drawImage(image, offsetX, offsetY, drawnWidth, drawnHeight);
}

function canvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("The image could not be saved as a JPEG."));
      },
      "image/jpeg",
      quality,
    );
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The image could not be saved in that format."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

function cleanScannedBackground(context: CanvasRenderingContext2D): void {
  const { canvas } = context;
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < pixels.data.length; index += 4) {
    const red = pixels.data[index];
    const green = pixels.data[index + 1];
    const blue = pixels.data[index + 2];

    if (red > 238 && green > 238 && blue > 238) {
      pixels.data[index] = 255;
      pixels.data[index + 1] = 255;
      pixels.data[index + 2] = 255;
      continue;
    }

    pixels.data[index] = Math.max(0, Math.min(255, (red - 128) * 1.25 + 128));
    pixels.data[index + 1] = Math.max(
      0,
      Math.min(255, (green - 128) * 1.25 + 128),
    );
    pixels.data[index + 2] = Math.max(
      0,
      Math.min(255, (blue - 128) * 1.25 + 128),
    );
  }

  context.putImageData(pixels, 0, 0);
}

export async function resizeToSpec({
  image,
  width,
  height,
  fit,
  background = "#ffffff",
  maxKB,
  crop = { x: 0, y: 0, zoom: 1 },
  cleanupBackground = false,
}: ResizeToSpecOptions): Promise<ResizeToSpecResult> {
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    throw new Error("Enter a valid width and height in pixels.");
  }
  if (!Number.isFinite(maxKB) || maxKB <= 0) {
    throw new Error("Enter a file size greater than 0 KB.");
  }
  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error("This image could not be opened. Try another file.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", {
    willReadFrequently: cleanupBackground,
  });
  if (!context) {
    throw new Error("Your browser could not prepare the image. Try another browser.");
  }

  drawImageToCanvas(context, image, width, height, fit, background, crop);
  if (cleanupBackground) {
    cleanScannedBackground(context);
  }

  const maxBytes = maxKB * 1024;
  const highestQualityBlob = await canvasToJpeg(canvas, MAX_QUALITY);
  if (highestQualityBlob.size <= maxBytes) {
    return {
      blob: highestQualityBlob,
      quality: MAX_QUALITY,
      widthPx: width,
      heightPx: height,
      fits: true,
    };
  }

  let bestQuality = MIN_QUALITY;
  let bestBlob = await canvasToJpeg(canvas, MIN_QUALITY);
  if (bestBlob.size > maxBytes) {
    return {
      blob: bestBlob,
      quality: MIN_QUALITY,
      widthPx: width,
      heightPx: height,
      fits: false,
    };
  }

  let lowerQuality = MIN_QUALITY;
  let higherQuality = MAX_QUALITY;

  for (let step = 0; step < QUALITY_SEARCH_STEPS; step += 1) {
    const quality = (lowerQuality + higherQuality) / 2;
    const blob = await canvasToJpeg(canvas, quality);

    if (blob.size <= maxBytes) {
      bestQuality = quality;
      bestBlob = blob;
      lowerQuality = quality;
    } else {
      higherQuality = quality;
    }
  }

  return {
    blob: bestBlob,
    quality: bestQuality,
    widthPx: width,
    heightPx: height,
    fits: true,
  };
}

export function createSampleImage(): Promise<HTMLImageElement> {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 600;

  const context = canvas.getContext("2d");
  if (!context) {
    return Promise.reject(new Error("Your browser could not create the sample image."));
  }

  context.fillStyle = "#e8eaf0";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#2336b8";
  context.fillRect(0, 0, 480, 108);
  context.fillStyle = "#ffffff";
  context.font = "600 24px sans-serif";
  context.fillText("SUBH TOOLS", 28, 48);
  context.font = "16px monospace";
  context.fillText("SAMPLE IMAGE", 28, 78);

  context.fillStyle = "#f4c95d";
  context.fillRect(36, 152, 100, 100);
  context.fillStyle = "#1a1d28";
  context.fillRect(156, 152, 288, 100);
  context.fillStyle = "#ffffff";
  context.fillRect(156, 274, 288, 76);
  context.fillStyle = "#5a6075";
  context.fillRect(36, 372, 408, 18);
  context.fillRect(36, 406, 320, 18);
  context.fillRect(36, 440, 368, 18);
  context.fillStyle = "#2336b8";
  context.fillRect(36, 500, 140, 56);
  context.fillStyle = "#ffffff";
  context.font = "16px sans-serif";
  context.fillText("TEST CROP", 54, 534);

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Your browser could not create the sample image."));
    image.src = canvas.toDataURL("image/png");
  });
}
