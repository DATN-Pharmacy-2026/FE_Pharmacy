import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const GoodsReceiptsPage: React.FC = () => (
  <div data-testid='goods-receipt-page' className='space-y-3'>
    <button data-testid='goods-receipt-create-button' className='hidden' />
    <DemoPlaceholderPage testId='goods-receipt-table' title='Phieu nhap chua ho tro trong demo' />
  </div>
);

export default GoodsReceiptsPage;

