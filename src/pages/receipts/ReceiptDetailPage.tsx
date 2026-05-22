import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { receiptApi } from '@services/operation/operation.api';
import { AppButton, AppCard, ErrorState, LoadingState } from '@components/common';
import type { Receipt } from '@services/operation/operation.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';

const ReceiptDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await receiptApi.detail(id);
      setReceipt(data);
      setError(null);
    } catch {
      setError('Không tải được hóa đơn.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (loading) return <LoadingState />;
  if (error || !receipt) return <ErrorState title="Hóa đơn" message={error || 'Không tìm thấy'} retry={load} />;

  return (
    <div data-testid="pos-receipt-detail-page" className="space-y-4">
      <h1 className="text-2xl font-bold no-print">Chi tiết hóa đơn</h1>
      <AppCard>
        <div data-testid="pos-receipt" className="space-y-2">
          <div data-testid="pos-receipt-code">Mã hóa đơn: {receipt.code || receipt.id}</div>
          <div>Thu ngân: {receipt.cashierName || '-'}</div>
          <div>Thanh toán: {receipt.paymentMethod || '-'}</div>
          <div>Thời gian: {formatDateTime(receipt.createdAt)}</div>
          <div data-testid="pos-receipt-total">Tổng tiền: {formatCurrencyVnd(receipt.totalAmount || 0)}</div>
          <div data-testid="pos-receipt-items">Chi tiết mặt hàng hiển thị theo dữ liệu backend.</div>
        </div>
        <AppButton data-testid="pos-print-receipt-button" className="no-print mt-4" onClick={() => window.print()}>
          In hóa đơn
        </AppButton>
      </AppCard>
      <style>{`@media print { .no-print,[data-testid='pos-header']{ display:none !important; } body * { visibility: hidden; } [data-testid='pos-receipt'], [data-testid='pos-receipt'] * { visibility: visible; } }`}</style>
    </div>
  );
};

export default ReceiptDetailPage;
