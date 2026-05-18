import React from 'react';
import { EmptyState } from '@components/common';

const PosShiftPage: React.FC = () => {
  return (
    <div data-testid="pos-shift-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Ca bán hàng</h1>
      <EmptyState title="Ca bán hàng chưa hỗ trợ trong demo" description="Chức năng mở/đóng ca sẽ được hoàn thiện ở phiên bản sau." />
    </div>
  );
};

export default PosShiftPage;
