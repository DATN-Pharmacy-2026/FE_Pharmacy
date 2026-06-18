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
  onHandoffClick?: () => void;
  handoffDisabled?: boolean;
  handoffLabel?: string;
}

const ChatMessage: React.FC<Props> = ({
  message,
  onHandoffClick,
  handoffDisabled = false,
  handoffLabel = 'Gap nhan vien tu van',
}) => {
  const isUser = message.role === 'user';

  return (
    <div className="online-chatbot-message">
      <div className={`online-chatbot-bubble ${isUser ? 'is-user' : 'is-bot'}`}>
        {message.content}
      </div>
      {!isUser && message.handoffRequired ? (
        <div className="online-chatbot-handoff">
          <button type="button" onClick={onHandoffClick} disabled={handoffDisabled}>
            {handoffLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default ChatMessage;
