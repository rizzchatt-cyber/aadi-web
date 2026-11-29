import localMap from './localProductImages.json';

const LOCAL_PRODUCT_IMAGES = localMap as Record<string, string[]>;

export function getProductImages(product: any): string[] {
  if (!product) return [];
  const local = product.id ? LOCAL_PRODUCT_IMAGES[product.id] : undefined;
  if (local && local.length > 0) {
    return local;
  }
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images;
  }
  if (product.imageUrl) {
    return [product.imageUrl];
  }
  return [];
}

export function getPrimaryProductImage(product: any): string {
  return getProductImages(product)[0] || '';
}
