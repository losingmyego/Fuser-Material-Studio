const IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const PNG_MIME = new Set(["image/png"]);

export function isRasterImageMime(mime: string): boolean {
  return IMAGE_MIME.has(mime);
}

export function isPngMime(mime: string): boolean {
  return PNG_MIME.has(mime);
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const r = reader.result;
      if (typeof r === "string") resolve(r);
      else reject(new Error("FileReader did not return a data URL"));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const r = reader.result;
      if (typeof r === "string") resolve(r);
      else reject(new Error("FileReader did not return text"));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsText(file);
  });
}
