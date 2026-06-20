import { useEffect, useState } from 'react';
import { catalogService } from '@services/catalog/catalog.service';
import type { Brand, Product } from '@services/catalog/catalog.types';
import {
  buildFallbackPublicCategories,
  normalizePublicCategories,
  type PublicCategory,
} from '@utils/public-category';

export function usePublicHomeData() {
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);

  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [brandsError, setBrandsError] = useState(false);

  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [featuredProductsLoading, setFeaturedProductsLoading] = useState(true);
  const [featuredProductsError, setFeaturedProductsError] = useState(false);

  const [bestSellerProducts, setBestSellerProducts] = useState<Product[]>([]);
  const [bestSellerProductsLoading, setBestSellerProductsLoading] = useState(true);
  const [bestSellerProductsError, setBestSellerProductsError] = useState(false);

  useEffect(() => {
    const fallbackCategories = buildFallbackPublicCategories();

    // Fetch categories
    catalogService.getCategories({
      isActive: true,
      limit: 100,
    })
      .then((res) => {
        const normalized = normalizePublicCategories(res).slice(0, 6);
        setCategories(normalized.length > 0 ? normalized : fallbackCategories);
        setCategoriesError(false);
      })
      .catch(() => {
        setCategories(fallbackCategories);
        setCategoriesError(false);
      })
      .finally(() => setCategoriesLoading(false));

    // Fetch brands
    catalogService.getBrands()
      .then((res) => {
        setBrands(res.filter(b => b.isActive !== false).slice(0, 6));
      })
      .catch(() => setBrandsError(true))
      .finally(() => setBrandsLoading(false));

    // Fetch featured products (temporary: use latest products)
    catalogService.getProducts({ status: 'ACTIVE', sortBy: 'createdAt', sortOrder: 'desc', page: 1, limit: 5 })
      .then((res) => {
        setFeaturedProducts(res.items);
      })
      .catch(() => setFeaturedProductsError(true))
      .finally(() => setFeaturedProductsLoading(false));

    // Fetch best seller products (temporary: use highest price products)
    catalogService.getProducts({ status: 'ACTIVE', sortBy: 'price', sortOrder: 'desc', page: 1, limit: 5 })
      .then((res) => {
        setBestSellerProducts(res.items);
      })
      .catch(() => setBestSellerProductsError(true))
      .finally(() => setBestSellerProductsLoading(false));
  }, []);

  return {
    categories,
    categoriesLoading,
    categoriesError,

    brands,
    brandsLoading,
    brandsError,

    featuredProducts,
    featuredProductsLoading,
    featuredProductsError,

    bestSellerProducts,
    bestSellerProductsLoading,
    bestSellerProductsError,
  };
}
