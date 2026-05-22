import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const StockTransfersPage: React.FC = () => (
  <div data-testid='stock-transfer-page' className='space-y-3'>
    <button data-testid='stock-transfer-create-button' className='hidden' />
    <DemoPlaceholderPage testId='stock-transfer-table' title='Chuyen kho chua ho tro trong demo' />
  </div>
);

export default StockTransfersPage;

