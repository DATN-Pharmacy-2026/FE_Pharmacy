import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const GoodsReceiptDetailPage: React.FC = () => (
  <div data-testid='goods-receipt-detail-page' className='space-y-3'>
    <input data-testid='goods-receipt-batch-code-input' className='hidden' />
    <input data-testid='goods-receipt-expiry-date-input' className='hidden' />
    <button data-testid='goods-receipt-submit-button' className='hidden' />
    <DemoPlaceholderPage testId='goods-receipt-items-table' title='Chi tiet phieu nhap chua ho tro trong demo' />
  </div>
);

export default GoodsReceiptDetailPage;

