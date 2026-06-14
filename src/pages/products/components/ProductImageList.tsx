import React, { useMemo, useState } from 'react';
import { ProductImage } from '@services/catalog/catalog.types';
import { AppButton } from '@components/common';

interface ProductImageListProps {
  images: ProductImage[];
  fallbackImageUrl?: string;
}

const galleryStyles = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    alignItems: 'center',
    width: '100%',
  },
  main: {
    display: 'block',
    width: '100%',
    maxWidth: 430,
    height: 'auto',
    aspectRatio: '1 / 1',
    objectFit: 'contain',
    borderRadius: 12,
    background: '#fff',
  },
  empty: {
    width: '100%',
    maxWidth: 430,
    aspectRatio: '1 / 1',
    borderRadius: 12,
    background: '#f1f5f9',
  },
  thumbs: {
    display: 'grid',
    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
    gap: 10,
    width: '100%',
  },
  thumbButton: {
    minHeight: 0,
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    background: '#fff',
    padding: 4,
  },
  activeThumbButton: {
    border: '1px solid #0f62fe',
    boxShadow: '0 0 0 1px #0f62fe',
  },
  thumbImage: {
    width: '100%',
    height: 'auto',
    aspectRatio: '1 / 1',
    objectFit: 'contain',
  },
} satisfies Record<string, React.CSSProperties>;

const ProductImageList: React.FC<ProductImageListProps> = ({ images, fallbackImageUrl }) => {
  const sortedImages = useMemo(() => [...images].sort((a, b) => a.sortOrder - b.sortOrder), [images]);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = sortedImages[activeIndex];

  if (!sortedImages.length) {
    if (fallbackImageUrl) {
      return (
        <div data-testid="public-product-gallery" className="product-detail-gallery" style={galleryStyles.root}>
          <img
            data-testid="public-product-main-image"
            src={fallbackImageUrl}
            alt="Ảnh sản phẩm"
            loading="lazy"
            decoding="async"
            className="product-detail-gallery__main"
            style={galleryStyles.main}
          />
        </div>
      );
    }
    return (
      <div data-testid="public-product-gallery" className="product-detail-gallery">
        <div className="product-detail-gallery__empty" style={galleryStyles.empty} />
        <p>Sản phẩm chưa có hình ảnh.</p>
      </div>
    );
  }

  return (
    <div data-testid="public-product-gallery" className="product-detail-gallery" style={galleryStyles.root}>
      <img
        data-testid="public-product-main-image"
        src={activeImage.url}
        alt={activeImage.alt || 'Ảnh sản phẩm'}
        loading="lazy"
        decoding="async"
        className="product-detail-gallery__main"
        style={galleryStyles.main}
      />
      <div className="product-detail-gallery__thumbs" style={galleryStyles.thumbs}>
        {sortedImages.map((image, index) => (
          <AppButton
            key={image.id}
            type="button"
            variant="outline"
            data-testid="public-product-thumbnail"
            onClick={() => setActiveIndex(index)}
            className={index === activeIndex ? 'active' : ''}
            style={index === activeIndex ? { ...galleryStyles.thumbButton, ...galleryStyles.activeThumbButton } : galleryStyles.thumbButton}
          >
            <img src={image.url} alt={image.alt || `Ảnh ${index + 1}`} loading="lazy" decoding="async" style={galleryStyles.thumbImage} />
          </AppButton>
        ))}
      </div>
    </div>
  );
};

export default ProductImageList;


