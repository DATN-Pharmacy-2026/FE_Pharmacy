import React, { useEffect, useState } from 'react';
import { AppButton, AppCard, EmptyState } from '@components/common';
import { userNotificationService, type UserNotification } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';
import { useTranslation } from 'react-i18next';
import AccountNav from '@components/public/AccountNav';
import { Button, Space, Tag, Pagination } from 'antd';
import { ShoppingOutlined, CloseOutlined, CheckCircleOutlined, RightOutlined, CloseCircleOutlined } from '@ant-design/icons';

const UserNotificationsPage: React.FC = () => {
  const { t } = useTranslation('public');
  useSeo(t('publicNotifications.seoTitle'), t('publicNotifications.seoDescription'));
  const [items, setItems] = useState<UserNotification[]>([]);

  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    setItems(userNotificationService.list());
  }, []);

  return (
    <div data-testid='user-notification-page' className='public-account-layout'>
      <AccountNav />
      <div style={{ flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 32, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: '#1f2937' }}>{t('publicNotifications.title') || 'Thông báo của tôi'}</h1>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <Space size="middle">
            <Button type={activeFilter === 'all' ? 'primary' : 'default'} shape="round" onClick={() => setActiveFilter('all')}>Tất cả</Button>
            <Button type={activeFilter === 'unread' ? 'primary' : 'default'} shape="round" onClick={() => setActiveFilter('unread')}>Chưa đọc</Button>
            <Button type={activeFilter === 'order' ? 'primary' : 'default'} shape="round" onClick={() => setActiveFilter('order')}>Đơn hàng</Button>
            <Button type={activeFilter === 'system' ? 'primary' : 'default'} shape="round" onClick={() => setActiveFilter('system')}>Hệ thống</Button>
          </Space>
          <Button 
            type="default" 
            shape="round" 
            icon={<CheckCircleOutlined style={{ color: '#1677ff' }} />} 
            style={{ color: '#1677ff', borderColor: '#1677ff', fontWeight: 500 }}
            onClick={() => setItems(userNotificationService.markAllRead())}
          >
            {t('publicNotifications.actions.markAllRead') || 'Đánh dấu đã đọc'}
          </Button>
        </div>

        {items.length === 0 ? (
          <EmptyState title={t('publicNotifications.emptyTitle')} description={t('publicNotifications.emptyDescription')} />
        ) : (
          <div>
            {items.map((item) => {
              const isSuccess = item.type === 'ORDER' && item.title.includes('thành công');
              const isFailed = item.title.includes('thất bại');
              
              return (
                <div 
                  key={item.id} 
                  style={{ 
                    padding: '20px 24px', 
                    border: item.read ? '1px solid #f0f0f0' : '1px solid #91caff', 
                    borderRadius: 12, 
                    backgroundColor: item.read ? '#fff' : '#f0f5ff', 
                    display: 'flex', 
                    gap: 16, 
                    marginBottom: 16, 
                    alignItems: 'center',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    if (!item.read) {
                      setItems(userNotificationService.markRead(item.id));
                    }
                  }}
                >
                  <div style={{ 
                    width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, 
                    backgroundColor: isFailed ? '#fff2f0' : (item.type === 'ORDER' ? '#f6ffed' : '#f0f5ff') 
                  }}>
                    {isFailed ? (
                      <CloseCircleOutlined style={{ fontSize: 24, color: '#ff4d4f' }} />
                    ) : (item.type === 'ORDER' ? (
                      <ShoppingOutlined style={{ fontSize: 24, color: '#52c41a' }} />
                    ) : (
                      <CheckCircleOutlined style={{ fontSize: 24, color: '#1677ff' }} />
                    ))}
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{item.title}</div>
                    <div style={{ fontSize: 14, color: '#595959', marginBottom: 8 }}>{item.message}</div>
                    <div style={{ fontSize: 12, color: '#8c8c8c', display: 'flex', alignItems: 'center' }}>
                      <Tag color="default" style={{ borderRadius: 4, marginRight: 8, border: 'none', backgroundColor: '#f0f0f0', color: '#595959' }}>{item.type}</Tag>
                      • {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
                    {!item.read ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1677ff', fontWeight: 600 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#1677ff' }} /> Chưa đọc
                      </div>
                    ) : (
                      <div style={{ color: '#8c8c8c' }}>Đã đọc</div>
                    )}
                    <RightOutlined style={{ color: '#bfbfbf' }} />
                  </div>
                </div>
              );
            })}
            
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32 }}>
              <Pagination defaultCurrent={1} total={items.length} showSizeChanger={false} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserNotificationsPage;
