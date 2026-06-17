import React, { useMemo, useState } from 'react';
import { Bot, X } from 'lucide-react';
import { chatbotService } from '@services/public/chatbot.service';

type ChatRole = 'bot' | 'user';
type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  handoffRequired?: boolean;
};

const BOT_WELCOME =
  'Xin chào, tôi là trợ lý PharmaPlus. Tôi có thể hỗ trợ thông tin sản phẩm và chính sách của nhà thuốc.';

const quickReplies = [
  'Panadol Extra dùng để làm gì?',
  'Nhà thuốc có đổi trả sản phẩm không?',
  'Panadol Extra giá bao nhiêu?',
  'Tôi cần gặp nhân viên tư vấn',
];

const OnlineChatbot: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isHandoffLoading, setIsHandoffLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'm0', role: 'bot', text: BOT_WELCOME },
  ]);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text },
    ]);
    setInput('');
    setIsLoading(true);
    try {
      const response = await chatbotService.ask({
        message: text,
        conversationId,
        context: {},
      });
      if (response.conversationId) {
        setConversationId(response.conversationId);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          role: 'bot',
          text: response.answer,
          handoffRequired: response.handoffRequired,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          role: 'bot',
          text: 'Hệ thống đang bận. Bạn vui lòng thử lại sau hoặc chọn gặp nhân viên tư vấn.',
          handoffRequired: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const requestHandoff = async () => {
    const lastUserMessage =
      [...messages].reverse().find((m) => m.role === 'user')?.text ??
      'Cần tư vấn thêm';
    setIsHandoffLoading(true);
    try {
      const response = await chatbotService.handoff(lastUserMessage);
      setMessages((prev) => [
        ...prev,
        {
          id: `h-${Date.now()}`,
          role: 'bot',
          text: response.handoffRequired
            ? 'Yêu cầu của bạn cần nhân viên tư vấn hỗ trợ thêm.'
            : 'Hiện câu hỏi này chưa cần chuyển nhân viên.',
          handoffRequired: response.handoffRequired,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `h-${Date.now()}`,
          role: 'bot',
          text: 'Chưa thể xử lý yêu cầu lúc này. Bạn vui lòng thử lại sau.',
          handoffRequired: true,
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
                <div
                  className={`online-chatbot-bubble ${
                    message.role === 'user' ? 'is-user' : 'is-bot'
                  }`}
                >
                  {message.text}
                </div>
                {message.role === 'bot' && message.handoffRequired ? (
                  <div className="online-chatbot-handoff">
                    <button type="button">Gặp nhân viên tư vấn</button>
                  </div>
                ) : null}
              </div>
            ))}
            {isLoading ? (
              <div className="online-chatbot-loading">Đang trả lời...</div>
            ) : null}
          </div>

          <div className="online-chatbot-quick">
            {quickReplies.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void sendMessage(item)}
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
              placeholder="Nhập câu hỏi..."
            />
            <button type="submit" disabled={!canSend}>
              Gửi
            </button>
          </form>
          <div className="online-chatbot-handoff">
            <button
              type="button"
              disabled={isHandoffLoading}
              onClick={() => void requestHandoff()}
            >
              {isHandoffLoading ? 'Đang xử lý...' : 'Gặp nhân viên tư vấn'}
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
