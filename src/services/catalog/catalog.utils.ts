import { Product, ProductImage } from '../../types/product';

export const getProductImageUrl = (product: Partial<Product> | any): string | undefined => {
  if (!product) return undefined;

  // 1. primaryImageUrl
  if (product.primaryImageUrl) return product.primaryImageUrl;

  // 2. imageUrl
  if (product.imageUrl) return product.imageUrl;

  // 3. thumbnailUrl
  if (product.thumbnailUrl) return product.thumbnailUrl;

  // 4. images.find(sortOrder === 0)
  if (product.images && Array.isArray(product.images)) {
    const primary = product.images.find((img: any) => img.sortOrder === 0);
    if (primary && primary.url) return primary.url;
  }

  // 5. ảnh có sortOrder nhỏ nhất trong images
  if (product.images && Array.isArray(product.images) && product.images.length > 0) {
    const sorted = [...product.images].sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0));
    if (sorted[0] && sorted[0].url) return sorted[0].url;
  }

  // 6. images[0].url
  if (product.images && Array.isArray(product.images) && product.images.length > 0) {
    if (product.images[0].url) return product.images[0].url;
  }

  // 7. productImages.find(sortOrder === 0)
  if (product.productImages && Array.isArray(product.productImages)) {
    const primary = product.productImages.find((img: any) => img.sortOrder === 0);
    if (primary && primary.url) return primary.url;
  }

  // 8. productImages[0].url
  if (product.productImages && Array.isArray(product.productImages) && product.productImages.length > 0) {
    if (product.productImages[0].url) return product.productImages[0].url;
  }

  return undefined;
};
