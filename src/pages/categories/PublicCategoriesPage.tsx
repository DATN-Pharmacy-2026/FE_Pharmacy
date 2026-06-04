import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { catalogService } from '@services/catalog/catalog.service';
import type { Category } from '@services/catalog/catalog.types';
import { useSeo } from '@hooks/useSeo';
import { EmptyState, ErrorState, LoadingState } from '@components/common';

const PublicCategoriesPage: React.FC = () => {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useSeo('Danh mục san pham | PharmPlus', 'Danh mục thuoc va san pham cham soc suc khoe.');

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setError('');
        const categories = await catalogService.getCategories();
        setItems(categories.filter((category) => category.isActive));
      } catch {
        setError('Không tải được danh mục san pham.');
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  if (loading) return <LoadingState message="Đang tải danh mục..." />;
  if (error) return <ErrorState title="Loi danh muc" message={error} />;

  return (
    <div data-testid="public-categories-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Danh mục san pham</h1>
      {items.length === 0 ? (
        <EmptyState title="Chưa có danh mục" description="Danh mục se duoc cap nhat som." />
      ) : (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.id}
            data-testid="public-category-card"
            to={`${ROUTE_PATHS.PRODUCTS}?categoryId=${item.id}`}
            className="rounded-xl border bg-white p-4 hover:border-sky-400"
          >
            <p className="font-semibold">{item.name}</p>
            <p className="mt-1 text-sm text-slate-500">{item.description || 'Danh mục thuoc va san pham cham soc suc khoe.'}</p>
          </Link>
        ))}
      </div>
      )}
    </div>
  );
};

export default PublicCategoriesPage;
