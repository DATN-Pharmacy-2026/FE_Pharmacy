import { useEffect, useState } from 'react';
import { catalogService } from '@services/catalog/catalog.service';
import type { Brand, Category, Product } from '@services/catalog/catalog.types';

export function usePublicHomeData() {
  const [categories, setCategories] = useState<Category[]>([]);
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
    // Fetch categories
    catalogService.getCategories()
      .then((res) => {
        setCategories(res.filter(c => c.isActive !== false).slice(0, 6));
      })
      .catch(() => setCategoriesError(true))
      .finally(() => setCategoriesLoading(false));

    // Fetch brands
    catalogService.getBrands()
      .then((res) => {
        setBrands(res.filter(b => b.isActive !== false).slice(0, 6));
      })
      .catch(() => setBrandsError(true))
      .finally(() => setBrandsLoading(false));

    // Fetch featured products (fallback to active products)
    catalogService.getProducts({ status: 'ACTIVE', page: 1, limit: 4 })
      .then((res) => {
        setFeaturedProducts(res.items);
      })
      .catch(() => setFeaturedProductsError(true))
      .finally(() => setFeaturedProductsLoading(false));

    // Fetch best seller products (fallback to active products)
    catalogService.getProducts({ status: 'ACTIVE', page: 1, limit: 8 })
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
