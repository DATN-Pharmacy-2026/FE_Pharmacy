export interface UserNotification {
  id: string;
  title: string;
  message: string;
  type: 'ORDER' | 'PAYMENT' | 'PROMOTION' | 'SYSTEM';
  read: boolean;
  createdAt: string;
}

const NOTIFICATION_KEY = 'pharmacy_user_notifications';

const readAll = (): UserNotification[] => {
  try {
    const raw = localStorage.getItem(NOTIFICATION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeAll = (items: UserNotification[]) => {
  localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(items));
};

export const userNotificationService = {
  list() {
    return readAll().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  push(payload: Omit<UserNotification, 'id' | 'createdAt' | 'read'>) {
    const next: UserNotification = {
      ...payload,
      id: crypto.randomUUID(),
      read: false,
      createdAt: new Date().toISOString(),
    };
    writeAll([next, ...readAll()]);
    return next;
  },
  markRead(id: string) {
    const next = readAll().map((item) => (item.id === id ? { ...item, read: true } : item));
    writeAll(next);
    return next;
  },
  markAllRead() {
    const next = readAll().map((item) => ({ ...item, read: true }));
    writeAll(next);
    return next;
  },
};

