import React from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquareText } from 'lucide-react';
import { useToast } from '@stores/toast.store';

const ChatbotFloatingButton: React.FC = () => {
  const { t } = useTranslation(['public', 'common']);
  const { push } = useToast();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    push(t('common.featureInDevelopment', { defaultValue: 'Tính năng đang phát triển' }), 'info');
  };

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-[60]">
      <div className="relative group">
        <button
          onClick={handleClick}
          className="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full bg-[#0B5FFF] text-white shadow-[0_8px_24px_rgba(11,95,255,0.3)] transition-all duration-300 hover:scale-105 hover:bg-[#0847C4] hover:shadow-[0_12px_32px_rgba(11,95,255,0.4)]"
          aria-label={t('publicHome.chatbot.label', { defaultValue: 'AI trợ lý dược sĩ' })}
        >
          <MessageSquareText size={24} className="md:w-7 md:h-7" />
        </button>

        {/* Tooltip for desktop only */}
        <div className="absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100 pointer-events-none hidden md:block">
          {t('publicHome.chatbot.tooltip', { defaultValue: 'AI trợ lý dược sĩ' })}
          <div className="absolute right-[-4px] top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-white" />
        </div>
      </div>
    </div>
  );
};

export default ChatbotFloatingButton;
