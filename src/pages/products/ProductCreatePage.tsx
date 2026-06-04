import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PackagePlus } from 'lucide-react';
import { catalogService } from '@services/catalog/catalog.service';
import ProductForm, { ProductFormValues } from './components/ProductForm';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useToast } from '@stores/toast.store';

const ProductCreatePage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useTranslation(['catalog', 'common']);

  const handleSubmit = async (data: ProductFormValues) => {
    try {
      setIsLoading(true);
      const { imageUrl, imageAlt, ...productPayload } = data;
      const newProduct = await catalogService.createProduct(productPayload);
      if (imageUrl?.trim()) {
        await catalogService.addProductImage(newProduct.id, {
          url: imageUrl.trim(),
          alt: imageAlt?.trim() || newProduct.name,
          sortOrder: 0,
        });
      }
      navigate(ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', newProduct.id));
    } catch {
      toast.push(t('common:states.failure'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <PackagePlus size={24} className="mr-2 text-blue-600" />
          {t('products.createPage.title')}
        </h1>
        <p className="text-gray-600">{t('products.createPage.description')}</p>
      </div>

      <ProductForm onSubmit={handleSubmit} onCancel={() => navigate(ROUTE_PATHS.PRODUCTS)} isLoading={isLoading} />
    </div>
  );
};

export default ProductCreatePage;
