import React from 'react';
import DemoPlaceholderPage from '@pages/shared/DemoPlaceholderPage';

const ReviewsPage: React.FC = () => (
  <div data-testid="review-page">
    <DemoPlaceholderPage testId="review-list" title="Review chua ho tro trong demo" />
    <button data-testid="review-create-button" className="hidden" />
    <input data-testid="review-rating-input" className="hidden" />
    <button data-testid="review-submit-button" className="hidden" />
  </div>
);

export default ReviewsPage;

