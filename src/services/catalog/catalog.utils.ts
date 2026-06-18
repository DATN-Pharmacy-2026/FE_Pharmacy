import env from '../../env';
import { Product } from '../../types/product';

const API_ORIGIN = env.VITE_API_BASE_URL.replace(/\/api\/?$/, '').replace(/\/+$/, '');

const normalizeInternalUploadPath = (value: string): string | undefined => {
  if (value.startsWith('/api/uploads/')) return value;
  if (value.startsWith('api/uploads/')) return `/${value}`;
  if (value.startsWith('/uploads/')) return `/api${value}`;
  if (value.startsWith('uploads/')) return `/api/${value}`;
  return undefined;
};

export const toRelativeUploadUrl = (url?: string | null): string | undefined => {
  if (typeof url !== 'string') return undefined;

  const trimmedUrl = url.trim();
  if (!trimmedUrl) return undefined;

  const normalizedPath = normalizeInternalUploadPath(trimmedUrl);
  if (normalizedPath) return normalizedPath;

  try {
    const parsedUrl = new URL(trimmedUrl);
    return normalizeInternalUploadPath(parsedUrl.pathname) ?? trimmedUrl;
  } catch {
    return trimmedUrl;
  }
};

export const normalizeCatalogImageUrl = (url?: string | null): string | undefined => {
  const relativeUploadUrl = toRelativeUploadUrl(url);
  if (!relativeUploadUrl) return undefined;

  if (relativeUploadUrl.startsWith('/api/uploads/')) {
    return `${API_ORIGIN}${relativeUploadUrl}`;
  }

  return relativeUploadUrl;
};

const pickPrimaryImageCandidate = (
  images?: Array<{ url?: string; sortOrder?: number | null }> | null,
): string | undefined => {
  if (!Array.isArray(images) || images.length === 0) return undefined;

  const primary = images.find((image) => image.sortOrder === 0 && image.url);
  if (primary?.url) return primary.url;

  const sorted = [...images].sort(
    (a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER),
  );
  if (sorted[0]?.url) return sorted[0].url;

  return images[0]?.url;
};

export const getProductImageUrl = (product: Partial<Product> | any): string | undefined => {
  if (!product) return undefined;

  if (product.primaryImageUrl) return normalizeCatalogImageUrl(product.primaryImageUrl);
  if (product.imageUrl) return normalizeCatalogImageUrl(product.imageUrl);
  if (product.thumbnailUrl) return normalizeCatalogImageUrl(product.thumbnailUrl);

  const imageUrl = pickPrimaryImageCandidate(product.images);
  if (imageUrl) return normalizeCatalogImageUrl(imageUrl);

  if (product.productImages && Array.isArray(product.productImages)) {
    const primary = product.productImages.find((img: any) => img.sortOrder === 0);
    if (primary?.url) return normalizeCatalogImageUrl(primary.url);
    if (product.productImages[0]?.url) {
      return normalizeCatalogImageUrl(product.productImages[0].url);
    }
  }

  return undefined;
};

export const normalizeProductImage = <T extends { url: string }>(image: T): T => ({
  ...image,
  url: normalizeCatalogImageUrl(image.url) || image.url,
});

export const normalizeProductImages = <T extends { images?: Array<{ url: string }> }>(
  product: T,
): T => ({
  ...product,
  images: product.images?.map((image) => normalizeProductImage(image)),
});
