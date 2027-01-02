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

function canvasToImage(canvas: HTMLCanvasElement): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Your browser could not create the sample image."));
    image.src = canvas.toDataURL("image/png");
  });
}

export function createSampleImage(): Promise<HTMLImageElement> {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 720;
  const x = canvas.getContext("2d");
  if (!x) {
    return Promise.reject(new Error("Your browser could not create the sample image."));
  }

  const g = x.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, "#dfe6d3");
  g.addColorStop(1, "#c3cfb4");
  x.fillStyle = g;
  x.fillRect(0, 0, 600, 720);

  x.fillStyle = "#55664c";
  x.beginPath();
  x.ellipse(300, 760, 250, 230, 0, Math.PI, 2 * Math.PI);
  x.fill();

  x.fillStyle = "#d9a47f";
  x.fillRect(262, 430, 76, 90);
  x.beginPath();
  x.ellipse(300, 340, 100, 125, 0, 0, 2 * Math.PI);
  x.fill();

  x.fillStyle = "#2a1d17";
  x.beginPath();
  x.ellipse(300, 250, 106, 70, 0, Math.PI, 2 * Math.PI);
  x.fill();
  x.beginPath();
  x.arc(262, 345, 7, 0, 7);
  x.arc(338, 345, 7, 0, 7);
  x.fill();

  x.strokeStyle = "#8a4b3a";
  x.lineWidth = 5;
  x.lineCap = "round";
  x.beginPath();
  x.moveTo(268, 405);
  x.quadraticCurveTo(300, 425, 332, 405);
  x.stroke();

  return canvasToImage(canvas);
}

export function createSampleSignature(): Promise<HTMLImageElement> {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 240;
  const x = canvas.getContext("2d");
  if (!x) {
    return Promise.reject(new Error("Your browser could not create the sample image."));
  }

  x.fillStyle = "#fff";
  x.fillRect(0, 0, 640, 240);
  x.strokeStyle = "#22304a";
  x.lineWidth = 6;
  x.lineCap = "round";
  x.lineJoin = "round";
  x.beginPath();
  x.moveTo(60, 150);
  x.bezierCurveTo(90, 40, 130, 40, 120, 130);
  x.bezierCurveTo(115, 190, 160, 60, 190, 110);
  x.bezierCurveTo(215, 150, 235, 70, 265, 100);
  x.bezierCurveTo(300, 140, 320, 60, 350, 95);
  x.bezierCurveTo(385, 135, 420, 70, 450, 100);
  x.bezierCurveTo(480, 130, 520, 90, 580, 120);
  x.stroke();
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(90, 185);
  x.bezierCurveTo(250, 165, 400, 200, 560, 170);
  x.stroke();

  return canvasToImage(canvas);
}
