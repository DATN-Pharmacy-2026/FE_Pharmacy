export const POS_DATA_CHANGED_EVENT = 'pos:data-changed';

export type PosDataChangedDetail = {
  orderId?: string;
  receiptId?: string;
  source?: 'sale' | 'payment' | 'receipt' | 'dashboard';
  at: string;
};

export const notifyPosDataChanged = (detail: Omit<PosDataChangedDetail, 'at'>) => {
  if (typeof window === 'undefined') return;

  window.dispatchEvent(
    new CustomEvent<PosDataChangedDetail>(POS_DATA_CHANGED_EVENT, {
      detail: {
        ...detail,
        at: new Date().toISOString(),
      },
    }),
  );
};

export const subscribePosDataChanged = (listener: (detail: PosDataChangedDetail) => void) => {
  if (typeof window === 'undefined') return () => undefined;

  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<PosDataChangedDetail>;
    listener(customEvent.detail);
  };

  window.addEventListener(POS_DATA_CHANGED_EVENT, handler as EventListener);
  return () => window.removeEventListener(POS_DATA_CHANGED_EVENT, handler as EventListener);
};
