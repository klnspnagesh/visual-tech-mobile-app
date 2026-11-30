// Reads the division logo the app downloaded at login (LocalDeviceStorage)
// into what the QR builder needs: a pixel sampler and a PNG data URI to embed.
// PNG/JPEG and SVG logos are both drawn with Skia, so an SVG logo (often saved
// under a .jpg name) works too. Any failure resolves to null: the caller then
// draws the plain code.
import RNFS from 'react-native-fs';
import { Skia, AlphaType, ColorType } from '@shopify/react-native-skia';
import { getCompanyLogoPath } from '../../services/LocalDeviceStorage';
import { sniffImageMime } from '../MediaUri';
import { samplerFromRGBA } from './sampler';

const MAX_SIDE = 256;

const drawToSurface = (w, h, draw) => {
  const surface = Skia.Surface.Make(w, h);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));
  draw(canvas);
  surface.flush();
  return surface.makeImageSnapshot();
};

/** base64 file contents -> Skia image at most MAX_SIDE on its longer side. */
export const rasterizeLogo = (base64) => {
  if (sniffImageMime(base64) === 'image/svg+xml') {
    const text = Skia.Data.fromBase64(base64);
    const svg = Skia.SVG.MakeFromData(text);
    if (!svg) return null;
    const sw = svg.width() || MAX_SIDE;
    const sh = svg.height() || MAX_SIDE;
    const k = MAX_SIDE / Math.max(sw, sh);
    const w = Math.max(1, Math.round(sw * k));
    const h = Math.max(1, Math.round(sh * k));
    return drawToSurface(w, h, (canvas) => canvas.drawSvg(svg, w, h));
  }
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(base64));
  if (!image) return null;
  const k = Math.min(1, MAX_SIDE / Math.max(image.width(), image.height()));
  const w = Math.max(1, Math.round(image.width() * k));
  const h = Math.max(1, Math.round(image.height() * k));
  return drawToSurface(w, h, (canvas) =>
    canvas.drawImageRect(image, Skia.XYWHRect(0, 0, image.width(), image.height()), Skia.XYWHRect(0, 0, w, h), Skia.Paint()),
  );
};

/** Bounding box of the visible part, so the logo fills its box in the code. */
export const opaqueBounds = (data, width, height) => {
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) { hasAlpha = true; break; }
  const isInk = (i) => (hasAlpha ? data[i + 3] > 16 : 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2] < 235);
  let minX = width; let minY = height; let maxX = -1; let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isInk((y * width + x) * 4)) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
};

/**
 * @returns {Promise<{ sampler, logo: { href: string } } | null>}
 */
export const loadDivisionLogo = async () => {
  try {
    const path = await getCompanyLogoPath();
    if (!path) return null;
    const base64 = await RNFS.readFile(path, 'base64');
    let image = rasterizeLogo(base64);
    if (!image) return null;
    const info = { width: image.width(), height: image.height(), colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul };
    let pixels = image.readPixels(0, 0, info);
    if (!pixels) return null;
    const box = opaqueBounds(pixels, info.width, info.height);
    if (!box) return null;
    if (box.w < info.width || box.h < info.height) {
      const src = image;
      image = drawToSurface(box.w, box.h, (canvas) =>
        canvas.drawImageRect(src, Skia.XYWHRect(box.x, box.y, box.w, box.h), Skia.XYWHRect(0, 0, box.w, box.h), Skia.Paint()),
      );
      if (!image) return null;
      pixels = image.readPixels(0, 0, { ...info, width: box.w, height: box.h });
      if (!pixels) return null;
    }
    const sampler = samplerFromRGBA(pixels, image.width(), image.height());
    return { sampler, logo: { href: `data:image/png;base64,${image.encodeToBase64()}` } };
  } catch (error) {
    console.warn('loadDivisionLogo failed:', error?.message);
    return null;
  }
};
