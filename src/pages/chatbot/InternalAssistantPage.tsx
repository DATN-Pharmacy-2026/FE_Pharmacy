import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Bot, Building2, ChevronDown, Send, Sparkles, Warehouse } from 'lucide-react';
import { AppBadge, AppButton, AppCard, AppPageHeader } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import {
  internalChatService,
  type InternalChatResponse,
  type InternalChatToolResult,
} from '@services/chatbot/internal-chat.service';
import { cn } from '@/lib/utils';

type ChatRole = 'user' | 'assistant';

type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  intent?: string;
  warnings?: string[];
  technicalDetails?: InternalChatResponse | null;
  createdAt: number;
  error?: boolean;
};

const SUGGESTED_QUESTIONS = [
  'Panadol Extra còn bao nhiêu hàng?',
  'Sản phẩm nào sắp hết hàng?',
  'Có lô thuốc nào gần hết hạn không?',
  'Đơn ORD-20260615-689800 trạng thái gì?',
  'Ca POS nào đang mở?',
] as const;

const createMessageId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `chat-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const mapErrorMessage = (error: any) => {
  const status = error?.response?.status;
  if (status === 401) return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn không có quyền sử dụng trợ lý nội bộ.';
  if (status >= 500) return 'Không thể kết nối trợ lý nội bộ, vui lòng thử lại sau.';
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Không thể kết nối trợ lý nội bộ, vui lòng thử lại sau.'
  );
};

const getIntentBadgeLabel = (intent?: string) => {
  if (!intent) return null;
  return intent.replaceAll('_', ' ').replaceAll('.', ' ').toUpperCase();
};

const renderToolSummary = (tool: InternalChatToolResult) => {
  if (!tool?.type) return 'Không có loại tool';
  const warnings = Array.isArray(tool.warnings) ? tool.warnings.length : 0;
  return warnings > 0 ? `${tool.type} • ${warnings} cảnh báo` : tool.type;
};

const InternalAssistantPage: React.FC = () => {
  const {
    selectedBranchId,
    selectedWarehouseId,
    selectedBranchName,
    selectedWarehouseName,
  } = useBranchContext();
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: createMessageId(),
      role: 'assistant',
      content:
        'Chào bạn, tôi có thể hỗ trợ tra cứu tồn kho, đơn hàng, lô hàng và ca bán hàng nội bộ.',
      createdAt: Date.now(),
    },
  ]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const contextSummary = useMemo(() => {
    const branchText = selectedBranchId
      ? selectedBranchName || selectedBranchId
      : 'Chưa chọn chi nhánh';
    const warehouseText = selectedWarehouseId
      ? selectedWarehouseName || selectedWarehouseId
      : 'Chưa chọn kho';

    return { branchText, warehouseText };
  }, [selectedBranchId, selectedBranchName, selectedWarehouseId, selectedWarehouseName]);

  const submitMessage = async (rawMessage?: string) => {
    const message = (rawMessage ?? draft).trim();
    if (!message || loading) return;

    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: 'user',
      content: message,
      createdAt: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setDraft('');
    setRequestError(null);
    setLoading(true);

    try {
      const response = await internalChatService.sendMessage({
        message,
        context: {
          branchId: selectedBranchId || undefined,
          warehouseId: selectedWarehouseId || undefined,
        },
      });

      const assistantMessage: ChatMessage = {
        id: createMessageId(),
        role: 'assistant',
        content: response.answer,
        intent: response.intent,
        warnings: response.warnings,
        technicalDetails: response,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = mapErrorMessage(error);
      setRequestError(errorMessage);
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'assistant',
          content: errorMessage,
          createdAt: Date.now(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="internal-assistant-page">
      <AppPageHeader
        title="Trợ lý nội bộ"
        description="Hỗ trợ tra cứu tồn kho, đơn hàng, lô hàng và ca bán hàng."
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <AppCard
          className="overflow-hidden border-sky-100 bg-gradient-to-b from-sky-50/70 via-white to-white"
          noPadding
        >
          <div className="border-b border-sky-100 px-5 py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500 text-white shadow-sm">
                  <Bot size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Khung chat nội bộ</h2>
                  <p className="text-sm text-slate-600">
                    Câu trả lời dùng dữ liệu nội bộ thật từ các service nghiệp vụ qua gateway.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <AppBadge className="border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-50">
                  <Building2 className="mr-1 h-3.5 w-3.5" />
                  {contextSummary.branchText}
                </AppBadge>
                <AppBadge className="border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-50">
                  <Warehouse className="mr-1 h-3.5 w-3.5" />
                  {contextSummary.warehouseText}
                </AppBadge>
              </div>
            </div>
          </div>

          <div className="max-h-[58vh] space-y-4 overflow-y-auto px-5 py-5">
            {messages.map((message) => {
              const isUser = message.role === 'user';
              const intentLabel = getIntentBadgeLabel(message.intent);

              return (
                <div
                  key={message.id}
                  className={cn('flex', isUser ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={cn(
                      'max-w-[88%] rounded-2xl px-4 py-3 shadow-sm',
                      isUser
                        ? 'bg-sky-600 text-white'
                        : message.error
                          ? 'border border-rose-200 bg-rose-50 text-rose-700'
                          : 'border border-slate-200 bg-white text-slate-900',
                    )}
                  >
                    {!isUser && (
                      <div className="mb-2 flex items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Trợ lý
                        </span>
                        {intentLabel ? (
                          <AppBadge className="border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-50">
                            {intentLabel}
                          </AppBadge>
                        ) : null}
                      </div>
                    )}

                    <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>

                    {!isUser && message.warnings && message.warnings.length > 0 ? (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        <div className="mb-1 flex items-center gap-2 font-medium">
                          <AlertCircle size={15} />
                          Cảnh báo
                        </div>
                        <ul className="space-y-1">
                          {message.warnings.map((warning, index) => (
                            <li key={`${message.id}-warning-${index}`}>• {warning}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {!isUser && message.technicalDetails ? (
                      <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80">
                        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium text-slate-700">
                          <span>Chi tiết kỹ thuật</span>
                          <ChevronDown size={16} />
                        </summary>
                        <div className="space-y-3 border-t border-slate-200 px-3 py-3 text-sm text-slate-700">
                          <div className="flex flex-wrap gap-2">
                            <AppBadge className="border-slate-200 bg-white text-slate-700 hover:bg-white">
                              mode: {message.technicalDetails.mode}
                            </AppBadge>
                            <AppBadge className="border-slate-200 bg-white text-slate-700 hover:bg-white">
                              requiresHuman: {message.technicalDetails.requiresHuman ? 'true' : 'false'}
                            </AppBadge>
                            <AppBadge className="border-slate-200 bg-white text-slate-700 hover:bg-white">
                              tools: {message.technicalDetails.toolResults?.length ?? 0}
                            </AppBadge>
                          </div>

                          {message.technicalDetails.toolResults?.length ? (
                            <div className="space-y-2">
                              {message.technicalDetails.toolResults.map((tool, index) => (
                                <div
                                  key={`${message.id}-tool-${index}`}
                                  className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                                >
                                  <p className="font-medium text-slate-900">{renderToolSummary(tool)}</p>
                                  {tool.data ? (
                                    <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 px-3 py-2 text-xs text-slate-100">
                                      {JSON.stringify(tool.data, null, 2)}
                                    </pre>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </details>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {loading ? (
              <div className="flex justify-start">
                <div className="max-w-[88%] rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-800 shadow-sm">
                  <div className="mb-2 flex items-center gap-2 font-medium">
                    <Sparkles size={16} className="animate-pulse" />
                    Trợ lý đang xử lý câu hỏi...
                  </div>
                  <div className="flex gap-1.5">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500" />
                  </div>
                </div>
              </div>
            ) : null}

            <div ref={endOfMessagesRef} />
          </div>

          <div className="border-t border-sky-100 bg-white px-5 py-4">
            {requestError ? (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {requestError}
              </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-inner">
              <textarea
                data-testid="internal-assistant-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void submitMessage();
                  }
                }}
                disabled={loading}
                rows={4}
                placeholder="Nhập câu hỏi nội bộ, ví dụ: Panadol Extra còn bao nhiêu hàng?"
                className="min-h-[112px] w-full resize-none rounded-xl border-0 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none ring-1 ring-slate-200 transition focus:ring-2 focus:ring-sky-400 disabled:cursor-not-allowed disabled:bg-slate-100"
              />

              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Enter để gửi, Shift + Enter để xuống dòng.
                </p>
                <AppButton
                  data-testid="internal-assistant-send"
                  loading={loading}
                  disabled={!draft.trim()}
                  onClick={() => void submitMessage()}
                  className="bg-sky-600 text-white hover:bg-sky-700"
                  rightIcon={!loading ? <Send size={16} /> : undefined}
                >
                  Gửi câu hỏi
                </AppButton>
              </div>
            </div>
          </div>
        </AppCard>

        <div className="space-y-4">
          <AppCard
            title="Câu hỏi gợi ý"
            description="Bấm nhanh để thử các tình huống tra cứu phổ biến trong nhà thuốc."
          >
            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setDraft(question);
                    void submitMessage(question);
                  }}
                  className="w-full rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-left text-sm text-sky-900 transition hover:border-sky-200 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {question}
                </button>
              ))}
            </div>
          </AppCard>

          <AppCard
            title="Phạm vi hiện tại"
            description="Trợ lý sẽ ưu tiên dữ liệu theo chi nhánh và kho bạn đang chọn ở thanh trên."
          >
            <div className="space-y-3 text-sm text-slate-700">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="mb-1 flex items-center gap-2 font-medium text-slate-900">
                  <Building2 size={16} />
                  Chi nhánh
                </div>
                <p>{contextSummary.branchText}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="mb-1 flex items-center gap-2 font-medium text-slate-900">
                  <Warehouse size={16} />
                  Kho
                </div>
                <p>{contextSummary.warehouseText}</p>
              </div>
            </div>
          </AppCard>
        </div>
      </div>
    </div>
  );
};

export default InternalAssistantPage;
