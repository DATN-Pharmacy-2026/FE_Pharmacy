import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const PurchaseOrderDetailPage: React.FC = () => (
  <div data-testid='purchase-order-detail-page' className='space-y-3'>
    <button data-testid='purchase-order-submit-button' className='hidden' />
    <button data-testid='purchase-order-cancel-button' className='hidden' />
    <DemoPlaceholderPage testId='purchase-order-items-table' title='Chi tiet phieu dat hang chua ho tro trong demo' />
  </div>
);

export default PurchaseOrderDetailPage;

