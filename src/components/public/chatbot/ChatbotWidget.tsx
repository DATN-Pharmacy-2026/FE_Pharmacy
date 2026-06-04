import React, { useMemo, useRef, useState } from 'react';
import { Bot, X } from 'lucide-react';
import { chatbotService, type ChatbotAskResponse } from '@services/public/chatbot.service';
import { sendChatbotTicketEmail } from '@services/email/email.service';
import ChatMessage, { type ChatMessageItem } from './ChatMessage';

const QUICK_QUESTIONS = [
  'Nhà thuốc có cho đổi trả sản phẩm không?',
  'Chính sách giao hang nhu the nao?',
  'Co nhung phuong thuc thanh toan nao?',
  'Toi dau nguc kho tho uong thuoc gi?',
];

const createGuestUserId = (): string => {
  const key = 'chatbot_guest_user_id';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `guest-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(key, generated);
  return generated;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [position, setPosition] = useState<{ right: number; bottom: number } | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: 0,
    startX: 0,
    startY: 0,
    startRight: 0,
    startBottom: 0,
    width: 0,
    height: 0,
  });
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Chao ban, toi co the ho tro ve doi tra, giao hang, thanh toan va thong tin san pham.',
    },
  ]);

  const canSend = useMemo(() => input.trim().length > 0 && !isLoading, [input, isLoading]);

  const handleTogglePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startRight: window.innerWidth - rect.right,
      startBottom: window.innerHeight - rect.bottom,
      width: rect.width,
      height: rect.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleTogglePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 5) {
      drag.moved = true;
    }

    setPosition({
      right: clamp(drag.startRight - deltaX, 8, window.innerWidth - drag.width - 8),
      bottom: clamp(drag.startBottom - deltaY, 8, window.innerHeight - drag.height - 8),
    });
  };

  const handleTogglePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current.active = false;
  };

  const handleToggleClick = () => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    setIsOpen((value) => !value);
  };

  const appendAssistant = (response: ChatbotAskResponse, emailWarning?: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.handoffTicketCode
          ? `${response.answer} Mã ticket: ${response.handoffTicketCode}.${emailWarning ? ` ${emailWarning}` : ''}`
          : response.answer,
        sources: response.sources,
        handoffRequired: response.handoffRequired,
      },
    ]);
    if (response.conversationId) {
      setConversationId(response.conversationId);
    }
  };

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatbotService.ask({
        userId: createGuestUserId(),
        message: text,
        conversationId,
      });
      let emailWarning = '';
      if (response.handoffRequired && response.handoffTicketCode) {
        try {
          await sendChatbotTicketEmail({
            ticket_code: response.handoffTicketCode,
            customer_name: 'Khách hàng online',
            customer_email: 'not-provided',
            question: text,
            created_at: new Date().toISOString(),
          });
        } catch (emailError) {
          console.error('[chatbot] ticket email failed', emailError);
          emailWarning = 'Email thong bao co the duoc gui cham hoac chua gui duoc.';
        }
      }
      appendAssistant(response, emailWarning);
    } catch (error) {
      console.error('[chatbot] ask failed', error);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'Hệ thống đang bận hoặc phản hồi chậm. Vui lòng thử lại sau ít phút.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="online-chatbot" style={position ? { right: position.right, bottom: position.bottom } : undefined}>
      {isOpen ? (
        <div className="online-chatbot-panel">
          <div className="online-chatbot-header">
            <strong>Pharmacy Assistant</strong>
            <button type="button" onClick={() => setIsOpen(false)}>
              <X size={16} />
            </button>
          </div>

          <div className="online-chatbot-messages">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isLoading ? <div className="online-chatbot-loading">Đang xử lý...</div> : null}
          </div>

          <div className="online-chatbot-quick">
            {QUICK_QUESTIONS.map((item) => (
              <button key={item} type="button" onClick={() => void sendMessage(item)} disabled={isLoading}>
                {item}
              </button>
            ))}
          </div>

          <form
            className="online-chatbot-input"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(input);
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              disabled={isLoading}
            />
            <button type="submit" disabled={!canSend}>
              Gui
            </button>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        className="online-chatbot-toggle"
        onClick={handleToggleClick}
        onPointerDown={handleTogglePointerDown}
        onPointerMove={handleTogglePointerMove}
        onPointerUp={handleTogglePointerUp}
        onPointerCancel={handleTogglePointerUp}
        aria-label={isOpen ? 'Đóng trợ lý AI' : 'Mở trợ lý AI'}
      >
        <Bot size={22} />
      </button>
    </div>
  );
};

export default ChatbotWidget;
