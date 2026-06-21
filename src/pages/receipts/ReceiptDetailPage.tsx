import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowRightLeft,
  Banknote,
  Building2,
  CalendarClock,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Package,
  Phone,
  Printer,
  ReceiptText,
  Ticket,
  UserRound,
} from 'lucide-react';
import { AppButton, ErrorState, LoadingState } from '@components/common';
import { receiptApi } from '@services/operation/operation.api';
import type { ReceiptPrintData, ReceiptPrintItem, ReceiptPrintPayment } from '@services/operation/operation.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import {
  formatReceiptItemName,
  formatReceiptItemTotal,
  formatReceiptItemUnitPrice,
  formatReceiptUnit,
  getReceiptCashier,
  getReceiptCustomerName,
  getReceiptCustomerPhone,
  getReceiptDisplayCode,
  getReceiptNote,
  getReceiptOrderCode,
  getReceiptPartyAddress,
  getReceiptPartyEmail,
  getReceiptPartyName,
  getReceiptPartyPhone,
  getReceiptPaymentLabel,
  getReceiptPaymentStatusLabel,
  getReceiptTimestamp,
  getReceiptTitle,
  sumPaymentAmount,
} from '@utils/receipt-print';
import '@styles/pos/receipt-detail.css';

const numberValue = (value?: number) => Number(value ?? 0);

const formatQty = (value?: number) => Number(value ?? 0).toLocaleString('vi-VN');

const paymentLabel = (data: ReceiptPrintData, payments: ReceiptPrintPayment[]) => {
  const method = data.receipt.paymentMethod || payments[0]?.method;
  return getReceiptPaymentLabel(method);
};

const ReceiptDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [printData, setPrintData] = useState<ReceiptPrintData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await receiptApi.printData(id);
      setPrintData(data);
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

  const receipt = printData?.receipt;
  const items = useMemo(
    () => (printData?.items?.length ? printData.items : receipt?.posOrder?.items || []),
    [printData, receipt?.posOrder?.items],
  );
  const payments = useMemo(
    () => (printData?.payments?.length ? printData.payments : receipt?.posOrder?.payments || []),
    [printData, receipt?.posOrder?.payments],
  );

  const subtotal = useMemo(() => {
    if (!receipt) return 0;
    const fallback = items.reduce((sum, item) => sum + numberValue(item.quantity) * numberValue(item.unitPrice), 0);
    return numberValue(receipt.posOrder?.subtotal ?? fallback);
  }, [items, receipt]);

  const discountTotal = useMemo(() => {
    if (!receipt) return 0;
    const fallback = items.reduce((sum, item) => sum + numberValue(item.discountAmount), 0);
    return numberValue(receipt.posOrder?.discountTotal ?? fallback);
  }, [items, receipt]);

  const shippingFee = useMemo(() => numberValue(receipt?.posOrder?.shippingFee), [receipt]);
  const taxTotal = useMemo(() => numberValue(receipt?.posOrder?.taxTotal), [receipt]);
  const totalAmount = useMemo(() => {
    if (!receipt) return 0;
    const fallback = Math.max(subtotal - discountTotal + shippingFee + taxTotal, 0);
    return numberValue(receipt.totalAmount ?? receipt.posOrder?.grandTotal ?? fallback);
  }, [discountTotal, receipt, shippingFee, subtotal, taxTotal]);

  const paidAmount = useMemo(() => {
    if (!receipt) return 0;
    return numberValue(receipt.posOrder?.amountPaid ?? sumPaymentAmount(payments));
  }, [payments, receipt]);

  const changeAmount = useMemo(() => {
    if (!receipt) return 0;
    return numberValue(receipt.posOrder?.changeAmount ?? Math.max(paidAmount - totalAmount, 0));
  }, [paidAmount, receipt, totalAmount]);

  const paymentStatus = useMemo(
    () => getReceiptPaymentStatusLabel(payments[0]?.status || receipt?.posOrder?.status || receipt?.paymentMethod, paidAmount, totalAmount),
    [paidAmount, payments, receipt, totalAmount],
  );

  const invoiceCode = useMemo(() => (printData ? getReceiptDisplayCode(printData) : ''), [printData]);
  const orderCode = useMemo(() => (printData ? getReceiptOrderCode(printData) : ''), [printData]);
  const timestamp = useMemo(() => (printData ? getReceiptTimestamp(printData) : undefined), [printData]);
  const cashierName = useMemo(() => (printData ? getReceiptCashier(printData) : 'Nhân viên POS'), [printData]);
  const customerName = useMemo(() => (printData ? getReceiptCustomerName(printData) : 'Khách lẻ'), [printData]);
  const customerPhone = useMemo(() => (printData ? getReceiptCustomerPhone(printData) : 'Chưa cung cấp'), [printData]);
  const branchName = useMemo(() => (printData ? getReceiptPartyName(printData) : 'PHARMAPLUS'), [printData]);
  const branchAddress = useMemo(() => (printData ? getReceiptPartyAddress(printData) : 'Đang cập nhật'), [printData]);
  const branchPhone = useMemo(() => (printData ? getReceiptPartyPhone(printData) : 'Đang cập nhật'), [printData]);
  const branchEmail = useMemo(() => (printData ? getReceiptPartyEmail(printData) : 'Đang cập nhật'), [printData]);
  const note = useMemo(() => (printData ? getReceiptNote(printData) : 'Cảm ơn quý khách đã mua hàng tại nhà thuốc.'), [printData]);

  const prescriptionInfo = useMemo(() => {
    const order = printData?.receipt?.posOrder as any;
    if (order?.requiresPrescription || order?.prescriptionNumber) {
      return {
        requiresPrescription: true,
        prescriptionNumber: order.prescriptionNumber,
        prescriptionDoctorName: order.prescriptionDoctorName,
        prescriptionDiagnosis: order.prescriptionDiagnosis || order.prescriptionNote || '',
      };
    }

    const localData = localStorage.getItem(`prescription_receipt_${id}`) || localStorage.getItem(`prescription_order_${id}`);
    if (localData) {
      try {
        return JSON.parse(localData);
      } catch {
        return null;
      }
    }
    return null;
  }, [printData, id]);

  if (loading) return <LoadingState />;
  if (error || !receipt || !printData) return <ErrorState title="Hóa đơn" message={error || 'Không tìm thấy'} retry={load} />;

  return (
    <div className="receipt-print-root" data-testid="pos-receipt-detail-page">
      <div className="receipt-toolbar no-print">
        <div className="receipt-toolbar__title">
          <ReceiptText className="receipt-toolbar__icon" />
          <div>
            <div className="receipt-toolbar__eyebrow">Preview / Print</div>
            <h1 className="receipt-toolbar__heading">Hóa đơn bán hàng</h1>
          </div>
        </div>
        <div className="receipt-toolbar__actions">
          <button type="button" className="receipt-toolbar__link" onClick={() => window.history.back()}>
            Quay lại
          </button>
          <AppButton data-testid="pos-print-receipt-button" className="receipt-toolbar__button" onClick={() => window.print()}>
            <Printer className="receipt-toolbar__button-icon" />
            In hóa đơn
          </AppButton>
        </div>
      </div>

      <article className="receipt-paper" data-testid="pos-receipt">
        <section className="receipt-section receipt-header">
          <div className="receipt-brand">
            <div className="receipt-brand__mark">RX</div>
            <div className="receipt-brand__meta">
              <div className="receipt-brand__name">{branchName}</div>
              <div className="receipt-brand__subline">
                <Building2 size={14} />
                <span>Nhà thuốc / Chi nhánh</span>
              </div>
            </div>
          </div>

          <div className="receipt-header__contact">
            <div className="receipt-contact-row">
              <MapPin size={14} />
              <span>{branchAddress}</span>
            </div>
            <div className="receipt-contact-row">
              <Phone size={14} />
              <span>{branchPhone}</span>
            </div>
            <div className="receipt-contact-row">
              <Mail size={14} />
              <span>{branchEmail}</span>
            </div>
          </div>
        </section>

        <section className="receipt-section receipt-info">
          <div className="receipt-title-block">
            <div className="receipt-title-block__eyebrow">HÓA ĐƠN BÁN HÀNG</div>
            <div className="receipt-title-block__title">{getReceiptTitle()}</div>
            <div className="receipt-title-block__subtitle">{invoiceCode}</div>
          </div>

          <div className="receipt-meta-grid">
            <div className="receipt-meta-item">
              <span className="receipt-meta-item__label">Mã hóa đơn</span>
              <span className="receipt-meta-item__value">{invoiceCode}</span>
            </div>
            <div className="receipt-meta-item">
              <span className="receipt-meta-item__label">Mã đơn hàng</span>
              <span className="receipt-meta-item__value">{orderCode}</span>
            </div>
            <div className="receipt-meta-item">
              <span className="receipt-meta-item__label">Thời gian tạo</span>
              <span className="receipt-meta-item__value">{formatDateTime(timestamp)}</span>
            </div>
            <div className="receipt-meta-item">
              <span className="receipt-meta-item__label">Thu ngân</span>
              <span className="receipt-meta-item__value">{cashierName}</span>
            </div>
            <div className="receipt-meta-item">
              <span className="receipt-meta-item__label">Khách hàng</span>
              <span className="receipt-meta-item__value">{customerName}</span>
            </div>
            <div className="receipt-meta-item">
              <span className="receipt-meta-item__label">Số điện thoại</span>
              <span className="receipt-meta-item__value">{customerPhone}</span>
            </div>
          </div>

          {prescriptionInfo && (
            <div className="mt-3 border-t border-dashed border-border/80 pt-3">
              <div className="flex items-center gap-1.5 font-bold text-red-600 dark:text-red-400 text-xs mb-2">
                <span>📋</span>
                <span>THÔNG TIN ĐƠN THUỐC KÊ ĐƠN</span>
              </div>
              <div className="receipt-meta-grid">
                <div className="receipt-meta-item">
                  <span className="receipt-meta-item__label">Số đơn thuốc</span>
                  <span className="receipt-meta-item__value">{prescriptionInfo.prescriptionNumber || '-'}</span>
                </div>
                <div className="receipt-meta-item">
                  <span className="receipt-meta-item__label">Bác sĩ kê đơn</span>
                  <span className="receipt-meta-item__value">{prescriptionInfo.prescriptionDoctorName || '-'}</span>
                </div>
                {prescriptionInfo.prescriptionDiagnosis && (
                  <div className="receipt-meta-item col-span-full">
                    <span className="receipt-meta-item__label">Chẩn đoán</span>
                    <span className="receipt-meta-item__value">{prescriptionInfo.prescriptionDiagnosis}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="receipt-section receipt-items">
          <div className="receipt-section__heading">
            <div className="receipt-section__label">
              <Package size={15} />
              <span>Chi tiết sản phẩm</span>
            </div>
            <div className="receipt-section__count">{items.length} dòng hàng</div>
          </div>

          <div className="receipt-table-wrap">
            <table className="receipt-table">
              <thead>
                <tr>
                  <th className="receipt-table__stt">STT</th>
                  <th>Tên sản phẩm</th>
                  <th className="receipt-table__unit">Đơn vị</th>
                  <th className="receipt-table__qty">SL</th>
                  <th className="receipt-table__money">Đơn giá</th>
                  <th className="receipt-table__money">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {items.length > 0 ? (
                  items.map((item: ReceiptPrintItem, index) => {
                    const unitPrice = formatReceiptItemUnitPrice(item);
                    const lineTotal = formatReceiptItemTotal(item);
                    return (
                      <tr key={item.id || `${item.productId || 'item'}-${index}`}>
                        <td className="receipt-table__stt">{String(index + 1).padStart(2, '0')}</td>
                        <td>
                          <div className="receipt-item-name">{formatReceiptItemName(item)}</div>
                          <div className="receipt-item-sku">{item.sku || item.productId || ''}</div>
                        </td>
                        <td className="receipt-table__unit">{formatReceiptUnit(item)}</td>
                        <td className="receipt-table__qty">{formatQty(item.quantity)}</td>
                        <td className="receipt-table__money">{formatCurrencyVnd(unitPrice)}</td>
                        <td className="receipt-table__money receipt-table__money--strong">{formatCurrencyVnd(lineTotal)}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td className="receipt-table__empty" colSpan={6}>
                      Không có dòng sản phẩm để hiển thị.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="receipt-section receipt-summary">
          <div className="receipt-section__heading">
            <div className="receipt-section__label">
              <Banknote size={15} />
              <span>Tổng kết thanh toán</span>
            </div>
            <div className="receipt-payment-pill">
              <Ticket size={14} />
              <span>{paymentStatus}</span>
            </div>
          </div>

          <div className="receipt-summary-grid">
            <div className="receipt-summary-note">
              <div className="receipt-summary-note__title">
                <FileText size={14} />
                <span>Ghi chú ngắn</span>
              </div>
              <p>{note}</p>
              <div className="receipt-summary-tags">
                <span className="receipt-summary-tag">
                  <UserRound size={12} />
                  {customerName}
                </span>
                <span className="receipt-summary-tag">
                  <CalendarClock size={12} />
                  {formatDateTime(timestamp)}
                </span>
                <span className="receipt-summary-tag">
                  <CreditCard size={12} />
                  {paymentLabel(printData, payments)}
                </span>
              </div>
            </div>

            <div className="receipt-totals">
              <div className="receipt-total-row">
                <span>Tạm tính</span>
                <strong>{formatCurrencyVnd(subtotal)}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Giảm giá</span>
                <strong>- {formatCurrencyVnd(discountTotal)}</strong>
              </div>
              {shippingFee > 0 && (
                <div className="receipt-total-row">
                  <span>Phí giao hàng</span>
                  <strong>{formatCurrencyVnd(shippingFee)}</strong>
                </div>
              )}
              <div className="receipt-total-row receipt-total-row--highlight">
                <span>Tổng thanh toán</span>
                <strong>{formatCurrencyVnd(totalAmount)}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Phương thức thanh toán</span>
                <strong>{paymentLabel(printData, payments)}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Trạng thái thanh toán</span>
                <strong>{paymentStatus}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Tiền khách đưa</span>
                <strong>{formatCurrencyVnd(paidAmount)}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Tiền thừa</span>
                <strong>{formatCurrencyVnd(changeAmount)}</strong>
              </div>
            </div>
          </div>

          {!!payments.length && (
            <div className="receipt-payments">
              <div className="receipt-payments__label">
                <ArrowRightLeft size={14} />
                <span>Thanh toán đã ghi nhận</span>
              </div>
              <div className="receipt-payments__list">
                {payments.map((payment, index) => (
                  <div key={payment.id || `${payment.method || 'payment'}-${index}`} className="receipt-payment-line">
                    <span>{getReceiptPaymentLabel(payment.method)}</span>
                    <span>{formatCurrencyVnd(payment.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="receipt-section receipt-footer">
          <div className="receipt-footer__note">
            <div className="receipt-footer__label">Ghi chú cho khách</div>
            <p>Vui lòng kiểm tra lại sản phẩm, số lượng và thông tin thanh toán trước khi rời quầy.</p>
          </div>
          <div className="receipt-footer__thanks">
            <div className="receipt-footer__thanks-title">Cảm ơn quý khách</div>
            <p>Hẹn gặp lại quý khách tại nhà thuốc.</p>
          </div>
          <div className="receipt-footer__printed">
            <span>Thời điểm in hóa đơn</span>
            <strong>{formatDateTime(new Date().toISOString())}</strong>
          </div>
        </section>
      </article>
    </div>
  );
};

export default ReceiptDetailPage;
