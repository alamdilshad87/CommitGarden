import { v2 as cloudinary } from 'cloudinary';

export function cloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
}

export function posterPublicId(username: string, year: number, month: number): string {
  return `${username.toLowerCase()}-${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Uploads the poster SVG, then returns a PNG delivery URL.
 * Cloudinary does the rasterising, so social cards and Instagram get a real image.
 */
export async function uploadPoster(svg: string, publicId: string): Promise<string> {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  const result = await cloudinary.uploader.upload(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, {
    folder: 'commit-gardens',
    public_id: publicId,
    overwrite: true,
    invalidate: true,
    resource_type: 'image',
  });

  return cloudinary.url(result.public_id, {
    secure: true,
    format: 'png',
    transformation: [{ width: 1080, crop: 'scale' }],
  });
}

/** Predictable URL for a poster that was already uploaded, used for link previews. */
export function posterPreviewUrl(username: string, year: number, month: number): string | null {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloud) return null;
  return `https://res.cloudinary.com/${cloud}/image/upload/c_scale,w_1200/commit-gardens/${posterPublicId(username, year, month)}.png`;
}
