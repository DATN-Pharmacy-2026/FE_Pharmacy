import React, { useMemo, useState } from 'react';
import { Bot, X } from 'lucide-react';
import { chatbotService, type ChatbotSource } from '@services/public/chatbot.service';

type ChatRole = 'bot' | 'user';
type ChatMessage = { id: string; role: ChatRole; text: string; sources?: ChatbotSource[] };
const showSources = false;

const BOT_WELCOME =
  'Xin chào, tôi là trợ lý PharmaPlus. Bạn cần tìm thuốc, kiểm tra đơn hàng hay tư vấn giao hàng?';

const quickReplies = [
  'Tôi muốn tìm thuốc cảm',
  'Giờ mở cửa',
  'Phí giao hàng',
  'Thanh toán thế nào?',
  'Tôi cần gặp dược sĩ',
];

const OnlineChatbot: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isHandoffLoading, setIsHandoffLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'm0', role: 'bot', text: BOT_WELCOME },
  ]);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    try {
      const response = await chatbotService.ask(text, 3);
      const botMessage: ChatMessage = {
        id: `b-${Date.now() + 1}`,
        role: 'bot',
        text: response.answer,
        sources: response.sources ?? [],
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch {
      const fallback: ChatMessage = {
        id: `b-${Date.now() + 1}`,
        role: 'bot',
        text: 'Hệ thống đang bận. Bạn vui lòng thử lại sau hoặc chọn chuyển dược sĩ.',
      };
      setMessages((prev) => [...prev, fallback]);
    } finally {
      setIsLoading(false);
    }
  };

  const requestHandoff = async () => {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.text ?? 'Cần tư vấn dược sĩ';
    setIsHandoffLoading(true);
    try {
      const response = await chatbotService.handoff(lastUserMessage);
      setMessages((prev) => [
        ...prev,
        {
          id: `h-${Date.now()}`,
          role: 'bot',
          text: `Đã tạo yêu cầu chuyển dược sĩ. Mã phiếu: ${response.ticketCode ?? 'N/A'}. Dự kiến liên hệ trong 15 phút.`,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `h-${Date.now()}`,
          role: 'bot',
          text: 'Chưa tạo được yêu cầu chuyển dược sĩ. Bạn vui lòng thử lại sau.',
        },
      ]);
    } finally {
      setIsHandoffLoading(false);
    }
  };

  return (
    <div className="online-chatbot">
      {open ? (
        <div className="online-chatbot-panel">
          <div className="online-chatbot-header">
            <strong>PharmaPlus Assistant</strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X size={16} />
            </button>
          </div>

          <div className="online-chatbot-messages">
            {messages.map((message) => (
              <div key={message.id} className="online-chatbot-message">
                <div className={`online-chatbot-bubble ${message.role === 'user' ? 'is-user' : 'is-bot'}`}>{message.text}</div>
                {message.role === 'bot' && showSources && message.sources?.length ? (
                  <div className="online-chatbot-sources">
                    {message.sources.map((source) => (
                      <div key={source.id} className="online-chatbot-source-item">
                        <strong>{source.title}</strong>
                        <span>{source.category} | score {source.score}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {isLoading ? <div className="online-chatbot-loading">Đang trả lời...</div> : null}
          </div>

          <div className="online-chatbot-quick">
            {quickReplies.map((item) => (
              <button key={item} type="button" onClick={() => void sendMessage(item)}>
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
              placeholder="Nhập câu hỏi..."
            />
            <button type="submit" disabled={!canSend}>
              Gui
            </button>
          </form>
          <div className="online-chatbot-handoff">
            <button type="button" disabled={isHandoffLoading} onClick={() => void requestHandoff()}>
              {isHandoffLoading ? 'Đang chuyển...' : 'Chuyển dược sĩ'}
            </button>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        className="online-chatbot-toggle"
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: 84,
          height: 84,
          minWidth: 84,
          minHeight: 84,
          borderRadius: 9999,
          border: 'none',
          padding: 0,
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: '#0b5cff',
          boxShadow: '0 12px 26px rgba(11, 92, 255, 0.45)',
        }}
      >
        <Bot size={40} strokeWidth={2.2} />
      </button>
    </div>
  );
};

export default OnlineChatbot;
