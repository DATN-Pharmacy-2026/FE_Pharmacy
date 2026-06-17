import React from 'react';

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessageItem {
  id: string;
  role: ChatRole;
  content: string;
  handoffRequired?: boolean;
  suggestedActions?: string[];
}

interface Props {
  message: ChatMessageItem;
}

const ChatMessage: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';
  return (
    <div className="online-chatbot-message">
      <div className={`online-chatbot-bubble ${isUser ? 'is-user' : 'is-bot'}`}>{message.content}</div>
      {!isUser && message.handoffRequired ? (
        <div className="online-chatbot-handoff">
          <button type="button">Gặp nhân viên tư vấn</button>
        </div>
      ) : null}
    </div>
  );
};

export default ChatMessage;
