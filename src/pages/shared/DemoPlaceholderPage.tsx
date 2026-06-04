import React from 'react';
import { EmptyState } from '@components/common';

interface DemoPlaceholderPageProps {
  testId: string;
  title: string;
  description?: string;
}

const DemoPlaceholderPage: React.FC<DemoPlaceholderPageProps> = ({
  testId,
  title,
  description = 'Chưa hỗ trợ trong demo. Vui lòng sử dụng các màn đã hoàn thiện trong luồng demo chính.',
}) => {
  return (
    <div data-testid={testId} className="space-y-4">
      <h1 className="text-2xl font-bold text-foreground">{title}</h1>
      <div className="rounded-xl border bg-card">
        <EmptyState title={title} description={description} />
      </div>
    </div>
  );
};

export default DemoPlaceholderPage;

