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
  description = 'Chua ho tro trong demo. Vui long su dung cac man da hoan thien trong luong demo chinh.',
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

