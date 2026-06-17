import React, { useMemo, useRef, useState } from 'react';
import { Bot, X } from 'lucide-react';
import { chatbotService, type ChatbotAskResponse } from '@services/public/chatbot.service';
import ChatMessage, { type ChatMessageItem } from './ChatMessage';

const QUICK_QUESTIONS = [
  'Nhà thuốc có cho đổi trả sản phẩm không?',
  'Chính sách giao hàng như thế nào?',
  'Panadol Extra dùng để làm gì?',
  'Tôi đang mang thai có dùng thuốc này được không?',
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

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
      content:
        'Chào bạn, tôi có thể hỗ trợ thông tin sản phẩm, công dụng, lưu ý và chính sách của nhà thuốc.',
    },
  ]);

  const canSend = useMemo(
    () => input.trim().length > 0 && !isLoading,
    [input, isLoading],
  );

  const handleTogglePointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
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

  const handleTogglePointerMove = (
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 5) {
      drag.moved = true;
    }

    setPosition({
      right: clamp(
        drag.startRight - deltaX,
        8,
        window.innerWidth - drag.width - 8,
      ),
      bottom: clamp(
        drag.startBottom - deltaY,
        8,
        window.innerHeight - drag.height - 8,
      ),
    });
  };

  const handleTogglePointerUp = (
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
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

  const appendAssistant = (response: ChatbotAskResponse) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        handoffRequired: response.handoffRequired,
        suggestedActions: response.suggestedActions,
      },
    ]);

    if (response.conversationId) {
      setConversationId(response.conversationId);
    }
  };

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || isLoading) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
      },
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatbotService.ask({
        message: text,
        conversationId,
        context: {},
      });
      appendAssistant(response);
    } catch (error) {
      console.error('[chatbot] ask failed', error);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content:
            'Hệ thống đang bận hoặc phản hồi chậm. Vui lòng thử lại sau ít phút.',
          handoffRequired: true,
          suggestedActions: ['Gặp nhân viên tư vấn'],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="online-chatbot"
      style={position ? { right: position.right, bottom: position.bottom } : undefined}
    >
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
            {isLoading ? (
              <div className="online-chatbot-loading">Đang xử lý...</div>
            ) : null}
          </div>

          <div className="online-chatbot-quick">
            {QUICK_QUESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void sendMessage(item)}
                disabled={isLoading}
              >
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
              Gửi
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
