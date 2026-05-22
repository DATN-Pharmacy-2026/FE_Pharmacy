import React, { useMemo, useState } from 'react';
import { ProductImage } from '@services/catalog/catalog.types';

interface ProductImageListProps {
  images: ProductImage[];
}

const ProductImageList: React.FC<ProductImageListProps> = ({ images }) => {
  const sortedImages = useMemo(() => [...images].sort((a, b) => a.sortOrder - b.sortOrder), [images]);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = sortedImages[activeIndex];

  if (!sortedImages.length) {
    return (
      <div data-testid="public-product-gallery" className="rounded-2xl border bg-white p-6">
        <div className="aspect-[4/3] w-full rounded-xl bg-slate-100" />
        <p className="mt-3 text-sm text-slate-500">San pham chua co hinh anh.</p>
      </div>
    );
  }

  return (
    <div data-testid="public-product-gallery" className="rounded-2xl border bg-white p-4">
      <img
        data-testid="public-product-main-image"
        src={activeImage.url}
        alt={activeImage.alt || 'product image'}
        loading="lazy"
        decoding="async"
        className="aspect-[4/3] w-full rounded-xl object-cover"
      />
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {sortedImages.map((image, index) => (
          <button
            key={image.id}
            type="button"
            data-testid="public-product-thumbnail"
            onClick={() => setActiveIndex(index)}
            className={`overflow-hidden rounded border ${index === activeIndex ? 'border-sky-500' : 'border-slate-200'}`}
          >
            <img src={image.url} alt={image.alt || `thumbnail-${index + 1}`} loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProductImageList;
