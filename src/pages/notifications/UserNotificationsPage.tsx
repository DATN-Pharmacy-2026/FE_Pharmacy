import React, { useEffect, useState } from 'react';
import { AppButton, AppCard, EmptyState } from '@components/common';
import { userNotificationService, type UserNotification } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const UserNotificationsPage: React.FC = () => {
  useSeo('Thong bao cua toi | PharmPlus', 'Theo doi cap nhat don hang va thanh toan.');
  const [items, setItems] = useState<UserNotification[]>([]);

  useEffect(() => {
    setItems(userNotificationService.list());
  }, []);

  return (
    <div data-testid="user-notification-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Thong bao cua toi</h1>
        <AppButton variant="outline" onClick={() => setItems(userNotificationService.markAllRead())}>
          Danh dau da doc
        </AppButton>
      </div>
      {items.length === 0 ? (
        <EmptyState title="Chua co thong bao" description="Thong bao don hang/thanh toan se hien thi tai day." />
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <AppCard key={item.id} className={item.read ? '' : 'border-sky-300'}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.message}</p>
                  <p className="text-xs text-slate-500">{item.type} • {new Date(item.createdAt).toLocaleString()}</p>
                </div>
                {!item.read && (
                  <button className="text-sm text-sky-700 underline" onClick={() => setItems(userNotificationService.markRead(item.id))}>
                    Da doc
                  </button>
                )}
              </div>
            </AppCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserNotificationsPage;
