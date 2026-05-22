import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppBadge } from '@components/common';

interface ProductPrescriptionBadgeProps {
  requiresPrescription: boolean;
  className?: string;
}

const ProductPrescriptionBadge: React.FC<ProductPrescriptionBadgeProps> = ({
  requiresPrescription,
  className,
}) => {
  const { t } = useTranslation('catalog');

  if (requiresPrescription) {
    return (
      <AppBadge
        variant="destructive"
        className={className}
        label={t('products.prescription.required')}
      />
    );
  }

  return (
    <AppBadge
      variant="secondary"
      className={className}
      label={t('products.prescription.notRequired')}
    />
  );
};

export default ProductPrescriptionBadge;

