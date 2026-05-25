import React, { useMemo, useState } from 'react';
import { Bot, X } from 'lucide-react';

type ChatRole = 'bot' | 'user';
type ChatMessage = { id: string; role: ChatRole; text: string };

const BOT_WELCOME =
  'Xin chào, tôi là trợ lý PharmaPlus. Bạn cần tìm thuốc, kiểm tra đơn hàng hay tư vấn giao hàng?';

const quickReplies = [
  'Tôi muốn tìm thuốc cảm',
  'Giờ mở cửa',
  'Phí giao hàng',
  'Thanh toán thế nào?',
];

const buildBotReply = (raw: string): string => {
  const text = raw.toLowerCase();
  if (text.includes('giờ') || text.includes('mở cửa')) {
    return 'Hệ thống nhà thuốc phục vụ 7:00 - 22:00 hằng ngày. Bạn có thể đặt online 24/7.';
  }
  if (text.includes('giao hàng') || text.includes('phí ship') || text.includes('phí giao')) {
    return 'Phí giao hàng tùy khu vực. Đơn từ 300.000đ thường được miễn phí giao nội thành.';
  }
  if (text.includes('thanh toán') || text.includes('payment')) {
    return 'Bạn có thể thanh toán COD, chuyển khoản, ví điện tử hoặc cổng thanh toán online.';
  }
  if (text.includes('đơn') || text.includes('order')) {
    return 'Bạn vào mục "Đơn hàng của tôi" để xem trạng thái đơn. Nếu cần, tôi có thể hướng dẫn chi tiết.';
  }
  if (text.includes('thuốc') || text.includes('cảm') || text.includes('ho')) {
    return 'Bạn hãy nhập tên hoạt chất ở ô tìm kiếm. Ví dụ: paracetamol, dextromethorphan, loratadin.';
  }
  return 'Mình đã nhận câu hỏi. Bạn có thể nói rõ hơn để mình hỗ trợ chính xác hơn nhé.';
};

const OnlineChatbot: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'm0', role: 'bot', text: BOT_WELCOME },
  ]);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  const sendMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const botMessage: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      role: 'bot',
      text: buildBotReply(text),
    };
    setMessages((prev) => [...prev, userMessage, botMessage]);
    setInput('');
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
              <div key={message.id} className={`online-chatbot-bubble ${message.role === 'user' ? 'is-user' : 'is-bot'}`}>
                {message.text}
              </div>
            ))}
          </div>

          <div className="online-chatbot-quick">
            {quickReplies.map((item) => (
              <button key={item} type="button" onClick={() => sendMessage(item)}>
                {item}
              </button>
            ))}
          </div>

          <form
            className="online-chatbot-input"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Nhap cau hoi..."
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
