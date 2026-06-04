import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { catalogService } from '@services/catalog/catalog.service';
import { Product } from '@services/catalog/catalog.types';
import ProductForm, { ProductFormValues } from './components/ProductForm';
import { ROUTE_PATHS } from '@routes/route-paths';
import { Edit } from 'lucide-react';
import { useToast } from '@stores/toast.store';

const ProductEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    if (id) {
      const fetchProduct = async () => {
        try {
          setIsLoading(true);
          const data = await catalogService.getProduct(id);
          setProduct(data);
        } catch (error) {
          console.error('Failed to fetch product', error);
          navigate(ROUTE_PATHS.PRODUCTS);
        } finally {
          setIsLoading(false);
        }
      };
      fetchProduct();
    }
  }, [id, navigate]);

  const handleSubmit = async (data: ProductFormValues) => {
    if (!id) return;
    try {
      setIsUpdating(true);
      const { imageUrl, imageAlt, ...productPayload } = data;
      const updatedProduct = await catalogService.updateProduct(id, productPayload);
      if (imageUrl?.trim()) {
        await catalogService.addProductImage(id, {
          url: imageUrl.trim(),
          alt: imageAlt?.trim() || updatedProduct.name,
          sortOrder: 0,
        });
      }
      navigate(ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', id));
    } catch {
      toast.push('Thao tác thất bại. Vui lòng thử lại.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return <div className="p-12 text-center text-gray-500">Loading product...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Edit size={24} className="mr-2 text-blue-600" />
          Edit Product: {product?.name}
        </h1>
        <p className="text-gray-600">Update pharmaceutical product information.</p>
      </div>

      {product && (
        <ProductForm 
          initialData={product}
          onSubmit={handleSubmit} 
          onCancel={() => navigate(ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', id!))} 
          isLoading={isUpdating} 
        />
      )}
    </div>
  );
};

export default ProductEditPage;

