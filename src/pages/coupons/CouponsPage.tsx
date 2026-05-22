import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const CouponsPage: React.FC = () => (
  <div data-testid="coupon-page" className="space-y-3">
    <DemoPlaceholderPage testId="coupon-table" title="Coupon chua ho tro trong demo" />
    <button data-testid="coupon-create-button" className="hidden" />
    <input data-testid="coupon-code-input" className="hidden" />
    <button data-testid="apply-coupon-button" className="hidden" />
  </div>
);

export default CouponsPage;

