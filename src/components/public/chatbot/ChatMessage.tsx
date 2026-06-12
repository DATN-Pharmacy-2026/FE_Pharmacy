import React from 'react';
import type { ChatbotSource } from '@services/public/chatbot.service';

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessageItem {
  id: string;
  role: ChatRole;
  content: string;
  sources?: ChatbotSource[];
  handoffRequired?: boolean;
}

interface Props {
  message: ChatMessageItem;
}

const showSources = false;

const ChatMessage: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';
  return (
    <div className="online-chatbot-message">
      <div className={`online-chatbot-bubble ${isUser ? 'is-user' : 'is-bot'}`}>{message.content}</div>
      {!isUser && showSources && message.sources?.length ? (
        <div className="online-chatbot-sources">
          {message.sources.map((source, idx) => (
            <div key={`${source.source}-${idx}`} className="online-chatbot-source-item">
              <strong>{source.title}</strong>
              <span>{source.source}</span>
            </div>
          ))}
        </div>
      ) : null}
      {!isUser && message.handoffRequired ? (
        <div className="online-chatbot-handoff">
          <span>Yeu cau da duoc chuyen den duoc si.</span>
        </div>
      ) : null}
    </div>
  );
};

export default ChatMessage;
