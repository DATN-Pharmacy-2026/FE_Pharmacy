import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const StockTransferDetailPage: React.FC = () => (
  <div data-testid='stock-transfer-detail-page' className='space-y-3'>
    <button data-testid='stock-transfer-submit-button' className='hidden' />
    <button data-testid='stock-transfer-receive-button' className='hidden' />
    <DemoPlaceholderPage testId='stock-transfer-items-table' title='Chi tiet chuyen kho chua ho tro trong demo' />
  </div>
);

export default StockTransferDetailPage;

