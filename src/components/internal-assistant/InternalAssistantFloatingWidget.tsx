import React, { useState } from 'react';
import { Bot, X } from 'lucide-react';
import InternalAssistantChatPanel from './InternalAssistantChatPanel';
import { Dialog, DialogContent, DialogTitle } from '@components/ui/dialog';
import { Sheet, SheetContent, SheetTitle } from '@components/ui/sheet';
import { useIsMobile } from '@hooks/use-mobile';

const InternalAssistantFloatingWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  return (
    <>
      <div className="pointer-events-none fixed bottom-4 right-4 z-[55] md:bottom-6 md:right-6">
        <div className="pointer-events-auto relative group">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-[0_14px_32px_rgba(14,116,144,0.35)] transition-all duration-300 hover:scale-105 hover:shadow-[0_18px_38px_rgba(14,116,144,0.45)]"
            aria-label={open ? 'Đóng trợ lý nội bộ' : 'Mở trợ lý nội bộ'}
            data-testid="internal-assistant-widget-toggle"
          >
            {open ? <X size={22} /> : <Bot size={22} />}
          </button>
          <div className="pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100 md:block">
            Trợ lý nội bộ
            <div className="absolute right-[-4px] top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-white" />
          </div>
        </div>
      </div>

      {isMobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            className="h-[85vh] rounded-t-[28px] border-0 bg-transparent p-0 shadow-none"
          >
            <div className="px-3 pb-3 pt-2">
              <div className="mx-auto mb-2 h-1.5 w-14 rounded-full bg-slate-300" />
              <SheetTitle className="sr-only">Trợ lý nội bộ</SheetTitle>
              <InternalAssistantChatPanel className="h-[calc(85vh-1rem)] rounded-[28px]" />
            </div>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            className="top-auto left-auto right-6 bottom-24 grid h-[600px] w-[420px] max-w-[calc(100vw-1.5rem)] translate-x-0 translate-y-0 gap-0 overflow-hidden border-0 bg-transparent p-0 shadow-none duration-200"
            aria-describedby={undefined}
          >
            <DialogTitle className="sr-only">Trợ lý nội bộ</DialogTitle>
            <InternalAssistantChatPanel />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default InternalAssistantFloatingWidget;
