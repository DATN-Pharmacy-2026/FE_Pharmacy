import React from 'react';
import { AppPageHeader } from '@components/common';
import InternalAssistantChatPanel from '@components/internal-assistant/InternalAssistantChatPanel';

const InternalAssistantPage: React.FC = () => {
  return (
    <div className="space-y-4" data-testid="internal-assistant-page">
      <AppPageHeader
        title="Trợ lý nội bộ"
        description="Giữ route này như trang dự phòng, còn trải nghiệm chính là widget nổi trong admin."
      />

      <InternalAssistantChatPanel className="h-[calc(100vh-14rem)] min-h-[620px]" />
    </div>
  );
};

export default InternalAssistantPage;
