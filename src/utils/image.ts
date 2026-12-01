import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const IMAGE_DIR = path.join(process.cwd(), 'public');
const DIMENSIONS_CACHE = new Map<string, { width: number; height: number }>();

export async function getImageDimensions(imagePath: string): Promise<{ width: number; height: number }> {
  if (DIMENSIONS_CACHE.has(imagePath)) {
    return DIMENSIONS_CACHE.get(imagePath)!;
  }

  const fullPath = path.join(IMAGE_DIR, imagePath);

  if (!fs.existsSync(fullPath)) {
    return { width: 1200, height: 630 };
  }

  try {
    const metadata = await sharp(fullPath).metadata();
    const dimensions = {
      width: metadata.width || 1200,
      height: metadata.height || 630,
    };
    DIMENSIONS_CACHE.set(imagePath, dimensions);
    return dimensions;
  } catch {
    return { width: 1200, height: 630 };
  }
}

function variantExists(candidate: string): boolean {
  return fs.existsSync(path.join(IMAGE_DIR, candidate));
}

// Swap the extension for a sibling variant, preferring .webp when both exist.
function withVariantExt(imagePath: string, suffix: string): string | null {
  const match = imagePath.match(/^(.*?)(-sm)?\.(jpe?g|png|webp)$/i);
  if (!match) return null;
  const [, stem, sm = '',] = match;
  const base = `${stem}${sm}${suffix}`;
  for (const ext of ['.webp', '.jpg', '.jpeg', '.png']) {
    const candidate = `${base}${ext}`;
    if (candidate !== imagePath && variantExists(candidate)) return candidate;
  }
  return null;
}

export function thumbSrc(imagePath: string): string {
  if (!imagePath.startsWith('/') || imagePath.includes('-sm.')) return imagePath;
  const sm = withVariantExt(imagePath, '-sm');
  // Fall back to the original when no pre-generated thumbnail exists, so a
  // missing -sm variant never renders a broken image on the card.
  return sm ?? imagePath;
}

// Article-cover srcset built from the pre-generated -sm/-md variants. Each
// candidate is checked on disk first, so an article whose image has no -md
// (or no -sm) variant still gets a valid srcset instead of a 404.
export function coverSrcset(imagePath: string, width: number): string {
  const candidates: string[] = [];
  const sm = thumbSrc(imagePath);
  if (sm !== imagePath) candidates.push(`${sm} 640w`);
  const md = withVariantExt(sm, '-md');
  if (md && md !== sm) candidates.push(`${md} 800w`);
  candidates.push(`${imagePath} ${width}w`);
  return candidates.join(', ');
}

// MIME type for RSS enclosures / og:image consumers.
export function imageMimeType(imagePath: string): string {
  if (/\.webp$/i.test(imagePath)) return 'image/webp';
  if (/\.png$/i.test(imagePath)) return 'image/png';
  return 'image/jpeg';
}
