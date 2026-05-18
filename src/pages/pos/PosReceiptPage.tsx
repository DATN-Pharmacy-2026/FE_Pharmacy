import React from 'react';
import ReceiptDetailPage from '@pages/receipts/ReceiptDetailPage';

const PosReceiptPage: React.FC = () => {
  return (
    <div data-testid="pos-receipt-detail-page">
      <ReceiptDetailPage />
    </div>
  );
};

export default PosReceiptPage;
