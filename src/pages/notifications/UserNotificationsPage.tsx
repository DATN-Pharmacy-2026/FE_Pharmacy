import React, { useEffect, useState } from 'react';
import { AppButton, AppCard, EmptyState } from '@components/common';
import { userNotificationService, type UserNotification } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';
import { useTranslation } from 'react-i18next';
import AccountNav from '@components/public/AccountNav';

const UserNotificationsPage: React.FC = () => {
  const { t } = useTranslation('public');
  useSeo(t('publicNotifications.seoTitle'), t('publicNotifications.seoDescription'));
  const [items, setItems] = useState<UserNotification[]>([]);

  useEffect(() => {
    setItems(userNotificationService.list());
  }, []);

  return (
    <div data-testid='user-notification-page' className='public-account-layout'>
      <AccountNav />
      <div className='public-account-content space-y-4'>
        <div className='flex items-center justify-between'>
          <h1 className='text-2xl font-bold'>{t('publicNotifications.title')}</h1>
          <AppButton variant='outline' onClick={() => setItems(userNotificationService.markAllRead())}>
            {t('publicNotifications.actions.markAllRead')}
          </AppButton>
        </div>
        {items.length === 0 ? (
          <EmptyState title={t('publicNotifications.emptyTitle')} description={t('publicNotifications.emptyDescription')} />
        ) : (
          <div className='space-y-2'>
            {items.map((item) => (
              <AppCard key={item.id} className={item.read ? '' : 'border-sky-300'}>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='font-semibold'>{item.title}</p>
                    <p className='text-sm text-slate-600'>{item.message}</p>
                    <p className='text-xs text-slate-500'>
                      {item.type} • {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  {!item.read && (
                    <button className='text-sm text-sky-700 underline' onClick={() => setItems(userNotificationService.markRead(item.id))}>
                      {t('publicNotifications.actions.markRead')}
                    </button>
                  )}
                </div>
              </AppCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserNotificationsPage;
