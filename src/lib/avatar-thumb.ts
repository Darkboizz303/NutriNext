// Shrinks a profile picture to a tiny square JPEG (about 3-6 KB) so it can be shown on the leaderboard.
// Browser only. Returns null if the picture can't be read.

export function makeThumbnail(src: string, size = 80, quality = 0.7): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(null);
    const img = new Image();
    img.onload = () => {
      try {
        const side = Math.min(img.width, img.height);
        if (!side) return resolve(null);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        // centre-crop to a square, then scale down
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        const out = canvas.toDataURL("image/jpeg", quality);
        resolve(out.length <= 12000 ? out : null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
