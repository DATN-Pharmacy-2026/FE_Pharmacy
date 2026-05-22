import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const PurchaseOrdersPage: React.FC = () => (
  <div data-testid='purchase-order-page' className='space-y-3'>
    <button data-testid='purchase-order-create-button' className='hidden' />
    <DemoPlaceholderPage testId='purchase-order-table' title='Phieu dat hang chua ho tro trong demo' />
  </div>
);

export default PurchaseOrdersPage;

