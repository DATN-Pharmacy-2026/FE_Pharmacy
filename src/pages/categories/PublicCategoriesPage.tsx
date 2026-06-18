import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { EmptyState, ErrorState, LoadingState } from '@components/common';
import { useSeo } from '@hooks/useSeo';
import { ROUTE_PATHS } from '@routes/route-paths';
import { catalogService } from '@services/catalog/catalog.service';
import { buildFallbackPublicCategories, normalizePublicCategories, type PublicCategory } from '@utils/public-category';

const PublicCategoriesPage: React.FC = () => {
  const [items, setItems] = useState<PublicCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useSeo(
    'Danh muc san pham | PharmPlus',
    'Danh muc thuoc va san pham cham soc suc khoe tai PharmPlus.',
  );

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setError('');
        const categories = await catalogService.getCategories({
          isActive: true,
          limit: 100,
        });
        const normalized = normalizePublicCategories(categories);
        setItems(normalized.length > 0 ? normalized : buildFallbackPublicCategories());
      } catch {
        setItems(buildFallbackPublicCategories());
        setError('');
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, []);

  if (loading) return <LoadingState message="Dang tai danh muc..." />;
  if (error) return <ErrorState title="Loi danh muc" message={error} />;

  return (
    <div data-testid="public-categories-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Danh muc san pham</h1>

      {items.length === 0 ? (
        <EmptyState
          title="Chua co danh muc"
          description="Danh muc se duoc cap nhat khi co san pham phu hop."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.id}
              data-testid="public-category-card"
              to={item.linkTo || `${ROUTE_PATHS.PRODUCTS}?categoryId=${encodeURIComponent(item.id)}`}
              className="rounded-xl border bg-white p-4 transition-colors hover:border-sky-400"
            >
              <p className="font-semibold">{item.name}</p>
              <p className="mt-1 text-sm text-slate-500">
                {item.description || 'Danh muc thuoc va san pham cham soc suc khoe.'}
              </p>
              {typeof item.productCount === 'number' && (
                <p className="mt-2 text-xs text-slate-400">{item.productCount} san pham</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default PublicCategoriesPage;
