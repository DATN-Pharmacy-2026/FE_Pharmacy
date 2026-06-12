import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ProductImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  alt?: string | null;
  fallbackSrc?: string;
  className?: string;
  imageClassName?: string;
}

const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  fallbackSrc = '/images/hero/product-fallback.svg',
  className = '',
  imageClassName = '',
  ...props
}) => {
  const { t } = useTranslation(['public']);
  const [hasError, setHasError] = useState(false);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (!hasError) {
      setHasError(true);
    }
    if (props.onError) {
      props.onError(e);
    }
  };

  const imageSrc = !src || hasError ? fallbackSrc : src;
  const imageAlt = alt || t('publicHome.product.imageAltFallback', { defaultValue: 'Hình ảnh sản phẩm' });

  return (
    <div className={`overflow-hidden bg-[#F5F9FF] flex items-center justify-center ${className}`}>
      <img
        {...props}
        src={imageSrc}
        alt={imageAlt}
        className={`w-full h-full object-contain transition-transform duration-300 hover:scale-105 ${imageClassName}`}
        onError={handleError}
      />
    </div>
  );
};

export default ProductImage;
