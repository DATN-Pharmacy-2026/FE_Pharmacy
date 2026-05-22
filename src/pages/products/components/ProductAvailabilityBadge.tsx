import React from 'react';

interface ProductAvailabilityBadgeProps {
  status: string;
  requiresPrescription?: boolean;
  labelOverride?: string;
}

const ProductAvailabilityBadge: React.FC<ProductAvailabilityBadgeProps> = ({ status, requiresPrescription, labelOverride }) => {
  if (labelOverride) {
    return <span className="stock-status stock-status--low-stock">{labelOverride}</span>;
  }
  if (requiresPrescription) {
    return <span className="stock-status stock-status--prescription-required">Can tu van</span>;
  }

  if (status === 'ACTIVE') {
    return <span className="stock-status stock-status--in-stock">Con hang</span>;
  }

  return <span className="stock-status stock-status--out-of-stock">Het hang</span>;
};

export default ProductAvailabilityBadge;
