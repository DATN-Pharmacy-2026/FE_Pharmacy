import React, { useMemo, useRef, useState } from 'react';
import { Bot, X } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import {
  chatbotService,
  type ChatbotAskResponse,
  type ChatbotConversationMessage,
} from '@services/public/chatbot.service';
import ChatMessage, { type ChatMessageItem } from './ChatMessage';

const QUICK_QUESTIONS = [
  'Nha thuoc co cho doi tra san pham khong?',
  'Chinh sach giao hang nhu the nao?',
  'Panadol Extra dung de lam gi?',
  'Toi dang mang thai co dung thuoc nay duoc khong?',
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const normalizePhone = (value: string) => value.replace(/[^\d+]/g, '');

const isValidPhone = (value: string) => {
  const normalized = normalizePhone(value);
  const digitsOnly = normalized.replace(/\D/g, '');
  return digitsOnly.length >= 9 && digitsOnly.length <= 11;
};

const getPublicBranchId = (): string | undefined => {
  const branchId =
    localStorage.getItem('pharmacy_public_pickup_branch_id') ||
    localStorage.getItem('pharmacy_public_branch_id') ||
    undefined;
  return branchId || undefined;
};

const ChatbotWidget: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isHandoffLoading, setIsHandoffLoading] = useState(false);
  const [handoffSubmitted, setHandoffSubmitted] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [isHandoffModalOpen, setIsHandoffModalOpen] = useState(false);
  const [position, setPosition] = useState<{ right: number; bottom: number } | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [handoffForm, setHandoffForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    message: '',
  });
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
        'Chao ban, toi co the ho tro thong tin san pham, cong dung, luu y va chinh sach cua nha thuoc.',
    },
  ]);

  const canSend = useMemo(
    () => input.trim().length > 0 && !isLoading,
    [input, isLoading],
  );

  const defaultCustomerName =
    user?.fullName || user?.displayName || user?.name || user?.username || '';
  const defaultCustomerPhone = user?.phone || user?.phoneNumber || user?.mobile || '';
  const defaultCustomerEmail = user?.email || '';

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

  const getLastUserMessage = () =>
    [...messages].reverse().find((message) => message.role === 'user')?.content?.trim() ||
    '';

  const getLastAssistantMessage = () =>
    [...messages]
      .reverse()
      .find((message) => message.role === 'assistant')?.content?.trim() || '';

  const toConversationPayload = (): ChatbotConversationMessage[] =>
    messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

  const guessHandoffReason = () => {
    const normalized = `${getLastUserMessage()} ${getLastAssistantMessage()}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (
      [
        'mang thai',
        'cho con bu',
        'tre em',
        'ngo doc',
        'kho tho',
        'dau nguc',
        'co giat',
        'sot cao',
      ].some((keyword) => normalized.includes(keyword))
    ) {
      return 'MEDICAL_SAFETY' as const;
    }

    if (normalized.includes('gia') || normalized.includes('san pham')) {
      return 'PRODUCT_ADVICE' as const;
    }

    return 'CHATBOT_UNSURE' as const;
  };

  const openHandoffModal = () => {
    const lastUserMessage = getLastUserMessage();
    setHandoffError(null);
    setHandoffForm((prev) => ({
      customerName: prev.customerName || defaultCustomerName,
      customerPhone: prev.customerPhone || defaultCustomerPhone,
      customerEmail: prev.customerEmail || defaultCustomerEmail,
      message: prev.message || lastUserMessage,
    }));
    setIsHandoffModalOpen(true);
  };

  const appendLocalAssistantMessage = (content: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        role: 'assistant',
        content,
      },
    ]);
  };

  const submitHandoff = async (override?: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    message?: string;
  }) => {
    if (isHandoffLoading || handoffSubmitted) {
      return;
    }

    const baseMessage = override?.message ?? getLastUserMessage();
    const payload = {
      customerName: (override?.customerName ?? defaultCustomerName).trim(),
      customerPhone: normalizePhone(override?.customerPhone ?? defaultCustomerPhone),
      customerEmail: (override?.customerEmail ?? defaultCustomerEmail).trim(),
      message: (baseMessage || 'Can duoc tu van them').trim(),
    };

    if (!payload.customerName || !payload.customerPhone || !isValidPhone(payload.customerPhone)) {
      openHandoffModal();
      return;
    }

    setIsHandoffLoading(true);
    setHandoffError(null);

    try {
      await chatbotService.createHandoffTicket({
        source: 'PUBLIC_CHATBOT',
        reason: guessHandoffReason(),
        message: payload.message,
        conversationId,
        conversation: toConversationPayload(),
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        customerEmail: payload.customerEmail || undefined,
        userId: isAuthenticated ? user?.id : undefined,
        branchId: getPublicBranchId(),
        latestChatbotReply: getLastAssistantMessage() || undefined,
      });

      setHandoffSubmitted(true);
      setIsHandoffModalOpen(false);
      appendLocalAssistantMessage(
        'Toi da gui yeu cau toi nhan vien tu van. Nhan vien nha thuoc se lien he ho tro ban.',
      );
    } catch (error) {
      console.error('[chatbot] handoff failed', error);
      const message =
        'Chua gui duoc yeu cau tu van, vui long thu lai hoac lien he hotline.';
      setHandoffError(message);
      appendLocalAssistantMessage(message);
    } finally {
      setIsHandoffLoading(false);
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
            'He thong dang ban hoac phan hoi cham. Vui long thu lai sau it phut.',
          handoffRequired: true,
          suggestedActions: ['Gap nhan vien tu van'],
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
              <ChatMessage
                key={message.id}
                message={message}
                onHandoffClick={() => void submitHandoff()}
                handoffDisabled={isHandoffLoading || handoffSubmitted}
                handoffLabel={
                  handoffSubmitted
                    ? 'Da gui yeu cau'
                    : isHandoffLoading
                      ? 'Dang gui yeu cau...'
                      : 'Gap nhan vien tu van'
                }
              />
            ))}
            {isLoading ? (
              <div className="online-chatbot-loading">Dang xu ly...</div>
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
              placeholder="Nhap cau hoi cua ban..."
              disabled={isLoading}
            />
            <button type="submit" disabled={!canSend}>
              Gui
            </button>
          </form>
        </div>
      ) : null}

      {isHandoffModalOpen ? (
        <div className="online-chatbot-modal-backdrop" onClick={() => setIsHandoffModalOpen(false)}>
          <div
            className="online-chatbot-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="online-chatbot-modal-header">
              <strong>Gui yeu cau tu van</strong>
              <button type="button" onClick={() => setIsHandoffModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="online-chatbot-modal-body">
              <label>
                Ho ten
                <input
                  value={handoffForm.customerName}
                  onChange={(event) =>
                    setHandoffForm((prev) => ({
                      ...prev,
                      customerName: event.target.value,
                    }))
                  }
                  placeholder="Nhap ho ten"
                />
              </label>
              <label>
                So dien thoai
                <input
                  value={handoffForm.customerPhone}
                  onChange={(event) =>
                    setHandoffForm((prev) => ({
                      ...prev,
                      customerPhone: event.target.value,
                    }))
                  }
                  placeholder="Nhap so dien thoai"
                />
              </label>
              <label>
                Email (neu co)
                <input
                  value={handoffForm.customerEmail}
                  onChange={(event) =>
                    setHandoffForm((prev) => ({
                      ...prev,
                      customerEmail: event.target.value,
                    }))
                  }
                  placeholder="Nhap email"
                />
              </label>
              <label>
                Noi dung can tu van
                <textarea
                  value={handoffForm.message}
                  onChange={(event) =>
                    setHandoffForm((prev) => ({
                      ...prev,
                      message: event.target.value,
                    }))
                  }
                  rows={4}
                  placeholder="Mo ta noi dung can tu van"
                />
              </label>
              {handoffError ? (
                <p className="online-chatbot-modal-error">{handoffError}</p>
              ) : null}
            </div>
            <div className="online-chatbot-modal-actions">
              <button
                type="button"
                className="is-secondary"
                onClick={() => setIsHandoffModalOpen(false)}
                disabled={isHandoffLoading}
              >
                Huy
              </button>
              <button
                type="button"
                onClick={() =>
                  void submitHandoff({
                    customerName: handoffForm.customerName,
                    customerPhone: handoffForm.customerPhone,
                    customerEmail: handoffForm.customerEmail,
                    message: handoffForm.message,
                  })
                }
                disabled={isHandoffLoading}
              >
                {isHandoffLoading ? 'Dang gui yeu cau...' : 'Gui yeu cau'}
              </button>
            </div>
          </div>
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
        aria-label={isOpen ? 'Dong tro ly AI' : 'Mo tro ly AI'}
      >
        <Bot size={22} />
      </button>
    </div>
  );
};

export default ChatbotWidget;
