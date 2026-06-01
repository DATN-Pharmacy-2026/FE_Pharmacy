import React, { useMemo, useState } from 'react';
import { Bot, X } from 'lucide-react';
import { chatbotService, type ChatbotAskResponse } from '@services/public/chatbot.service';
import ChatMessage, { type ChatMessageItem } from './ChatMessage';

const QUICK_QUESTIONS = [
  'Nha thuoc co cho doi tra san pham khong?',
  'Chinh sach giao hang nhu the nao?',
  'Co nhung phuong thuc thanh toan nao?',
  'Toi dau nguc kho tho uong thuoc gi?',
];

const createGuestUserId = (): string => {
  const key = 'chatbot_guest_user_id';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const generated = crypto.randomUUID();
  localStorage.setItem(key, generated);
  return generated;
};

const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Chao ban, toi co the ho tro ve doi tra, giao hang, thanh toan va thong tin san pham.',
    },
  ]);

  const canSend = useMemo(() => input.trim().length > 0 && !isLoading, [input, isLoading]);

  const appendAssistant = (response: ChatbotAskResponse) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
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
      appendAssistant(response);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'He thong dang ban hoac phan hoi cham. Vui long thu lai sau it phut.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="online-chatbot">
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
            {isLoading ? <div className="online-chatbot-loading">Dang xu ly...</div> : null}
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
              placeholder="Nhap cau hoi cua ban..."
              disabled={isLoading}
            />
            <button type="submit" disabled={!canSend}>
              Gui
            </button>
          </form>
        </div>
      ) : null}

      <button type="button" className="online-chatbot-toggle" onClick={() => setIsOpen((v) => !v)}>
        <Bot size={22} />
      </button>
    </div>
  );
};

export default ChatbotWidget;
