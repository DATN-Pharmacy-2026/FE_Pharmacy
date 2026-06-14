import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AppCard } from '@components/common';
import { accountService, type UserAddress } from '@services/public/account.service';
import { useSeo } from '@hooks/useSeo';
import AccountNav from '@components/public/AccountNav';
import { useTranslation } from 'react-i18next';
import { Input, Button, Select, DatePicker, Skeleton, message, Modal, Form, Tag, Popconfirm } from 'antd';
import {
  CameraOutlined,
  CheckCircleFilled,
  SafetyCertificateFilled,
  InfoCircleOutlined,
  EnvironmentFilled,
  MailOutlined,
  SketchOutlined,
  EditOutlined,
  DeleteOutlined,
  StarOutlined,
  StarFilled
} from '@ant-design/icons';
import dayjs from 'dayjs';

type OrderPlacedState = {
  orderPlaced?: boolean;
  orderCode?: string;
  orderStatus?: string;
};

const AccountPage: React.FC = () => {
  const { t } = useTranslation('public');
  const location = useLocation();
  const orderPlacedState = (location.state || {}) as OrderPlacedState;
  useSeo(t('publicAccount.seoTitle'), t('publicAccount.seoDescription'));

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profile, setProfile] = useState<any>({});
  const [addresses, setAddresses] = useState<UserAddress[]>([]);

  // Address modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchProfile();
    fetchAddresses();
  }, []);

  const fetchProfile = async () => {
    setLoadingProfile(true);
    try {
      const data = await accountService.getProfile();
      setProfile(data);
    } catch (error: any) {
      message.error(error?.response?.data?.message || 'Không thể tải thông tin hồ sơ');
    } finally {
      setLoadingProfile(false);
    }
  };

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const data = await accountService.getAddresses();
      setAddresses(data);
    } catch (error: any) {
      message.error(error?.response?.data?.message || 'Không thể tải danh sách địa chỉ');
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const dto = {
        fullName: profile.fullName,
        phone: profile.phone,
        gender: profile.gender,
        birthday: profile.birthday ? dayjs(profile.birthday).toISOString() : undefined,
      };
      await accountService.saveProfile(dto);
      message.success('Cập nhật hồ sơ thành công');
      fetchProfile();
    } catch (error: any) {
      message.error(error?.response?.data?.message || 'Lỗi khi cập nhật hồ sơ');
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddAddressModal = () => {
    setEditingAddress(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const openEditAddressModal = (address: UserAddress) => {
    setEditingAddress(address);
    form.setFieldsValue({
      label: address.label,
      receiverName: address.receiverName,
      phone: address.phone,
      addressLine: address.addressLine,
      isDefault: address.isDefault,
    });
    setIsModalOpen(true);
  };

  const handleSaveAddress = async () => {
    try {
      const values = await form.validateFields();
      setSavingAddress(true);
      if (editingAddress) {
        await accountService.updateAddress(editingAddress.id, values);
        message.success('Cập nhật địa chỉ thành công');
      } else {
        await accountService.createAddress(values);
        message.success('Thêm địa chỉ thành công');
      }
      setIsModalOpen(false);
      fetchAddresses();
    } catch (error: any) {
      if (error?.response?.data?.message) {
        message.error(error.response.data.message);
      }
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await accountService.removeAddress(id);
      message.success('Xóa địa chỉ thành công');
      fetchAddresses();
    } catch (error: any) {
      message.error(error?.response?.data?.message || 'Lỗi khi xóa địa chỉ');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      await accountService.setDefaultAddress(id);
      message.success('Đã đặt làm địa chỉ mặc định');
      fetchAddresses();
    } catch (error: any) {
      message.error(error?.response?.data?.message || 'Lỗi khi cập nhật địa chỉ mặc định');
    }
  };

  return (
    <div data-testid="account-page" className="public-account-layout">
      <AccountNav />
      <div className="public-account-content">
        <div style={{ backgroundColor: '#fff', borderRadius: 12, padding: '32px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>

          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>Tài khoản của tôi</h1>
            <p style={{ color: '#64748b', fontSize: 14 }}>Quản lý thông tin cá nhân, địa chỉ và theo dõi đơn hàng của bạn.</p>
          </div>

          {orderPlacedState.orderPlaced ? (
            <AppCard className="border-emerald-200 bg-emerald-50 text-emerald-800 shadow-none mb-6">
              <div data-testid="account-order-success-message" className="font-semibold">
                Đặt hàng thành công
              </div>
              <p className="mt-1 text-sm">
                Mã đơn: {orderPlacedState.orderCode || '-'} · Trạng thái: {orderPlacedState.orderStatus || 'PENDING'}
              </p>
            </AppCard>
          ) : null}

          {/* Profile Section */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 24, marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 24 }}>Thông tin cá nhân</h2>

            {loadingProfile ? (
              <Skeleton active avatar={{ size: 100 }} paragraph={{ rows: 4 }} />
            ) : (
              <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
                {/* Left Column: Avatar */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 180 }}>
                  <div style={{ width: 100, height: 100, borderRadius: '50%', backgroundColor: '#e0f2fe', display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', marginBottom: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#bae6fd', position: 'absolute', top: 16 }}></div>
                    <div style={{ width: 70, height: 35, borderRadius: '35px 35px 0 0', backgroundColor: '#bae6fd', position: 'absolute', bottom: 16 }}></div>
                    <div style={{ position: 'absolute', bottom: 0, right: 0, backgroundColor: '#fff', borderRadius: '50%', padding: 4, border: '1px solid #e2e8f0', cursor: 'pointer' }}>
                      <CameraOutlined style={{ color: '#64748b', fontSize: 14 }} />
                    </div>
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>{profile.fullName || profile.username || 'Người dùng'}</h3>
                  <div style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '4px 12px', borderRadius: 100, fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <SafetyCertificateFilled /> Thành viên PharmPlus
                  </div>
                </div>

                {/* Middle Column: Form */}
                <div style={{ flex: '1 1 300px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px 24px', alignContent: 'start' }}>
                  <div>
                    <div style={{ fontSize: 13, color: '#475569', marginBottom: 6, fontWeight: 500 }}>Họ và tên</div>
                    <Input size="large" value={profile.fullName || ''} onChange={(e) => setProfile((p: any) => ({ ...p, fullName: e.target.value }))} style={{ borderRadius: 8 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#475569', marginBottom: 6, fontWeight: 500 }}>Email</div>
                    <Input size="large" value={profile.email || ''} disabled style={{ borderRadius: 8, backgroundColor: '#f8fafc', color: '#94a3b8' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#475569', marginBottom: 6, fontWeight: 500 }}>Số điện thoại</div>
                    <Input size="large" value={profile.phone || ''} onChange={(e) => setProfile((p: any) => ({ ...p, phone: e.target.value }))} placeholder="Nhập số điện thoại" style={{ borderRadius: 8 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#475569', marginBottom: 6, fontWeight: 500 }}>Ngày sinh</div>
                    <DatePicker 
                      size="large" 
                      placeholder="Chưa cập nhật" 
                      style={{ width: '100%', borderRadius: 8 }} 
                      value={profile.birthday ? dayjs(profile.birthday) : undefined}
                      onChange={(date) => setProfile((p: any) => ({ ...p, birthday: date ? date.toISOString() : undefined }))}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#475569', marginBottom: 6, fontWeight: 500 }}>Giới tính</div>
                    <Select 
                      size="large" 
                      placeholder="Chưa cập nhật" 
                      style={{ width: '100%' }}
                      value={profile.gender}
                      onChange={(val) => setProfile((p: any) => ({ ...p, gender: val }))}
                      allowClear
                    >
                      <Select.Option value="male">Nam</Select.Option>
                      <Select.Option value="female">Nữ</Select.Option>
                      <Select.Option value="other">Khác</Select.Option>
                    </Select>
                  </div>

                  <div style={{ gridColumn: '1 / -1', marginTop: 8, display: 'flex', gap: 12 }}>
                    <Button type="primary" size="large" loading={savingProfile} onClick={handleSaveProfile} style={{ borderRadius: 8, fontWeight: 600, padding: '0 24px', backgroundColor: '#1677ff', borderColor: '#1677ff', color: '#fff' }}>Lưu thay đổi</Button>
                    <Button type="primary" size="large" style={{ borderRadius: 8, fontWeight: 600, padding: '0 24px', backgroundColor: '#1677ff', borderColor: '#1677ff', color: '#fff' }}>Đổi mật khẩu</Button>
                  </div>
                </div>

                {/* Right Column: Status Cards */}
                <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ backgroundColor: '#f8fafc', borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: '#eff6ff', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <MailOutlined style={{ color: '#1677ff', fontSize: 16 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>Email đã xác thực</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Tài khoản được bảo vệ</div>
                    </div>
                    <CheckCircleFilled style={{ color: '#22c55e', fontSize: 16 }} />
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: '#dcfce7', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <SafetyCertificateFilled style={{ color: '#22c55e', fontSize: 16 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>Tài khoản hoạt động</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Tài khoản hoạt động bình thường</div>
                    </div>
                    <CheckCircleFilled style={{ color: '#22c55e', fontSize: 16 }} />
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: '#eff6ff', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <SketchOutlined style={{ color: '#1677ff', fontSize: 16 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>Thành viên PharmPlus</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Cảm ơn bạn đồng hành cùng chúng tôi</div>
                    </div>
                    <CheckCircleFilled style={{ color: '#22c55e', fontSize: 16 }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Address Book Section */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: '32px 24px', display: 'flex', gap: 32, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 220px', maxWidth: 300 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>Sổ địa chỉ</h2>
              <p style={{ color: '#64748b', fontSize: 14 }}>Lưu địa chỉ để đặt hàng nhanh hơn.</p>
              <Button type="primary" size="large" onClick={openAddAddressModal} style={{ marginTop: 16, borderRadius: 8, fontWeight: 600, backgroundColor: '#1677ff', borderColor: '#1677ff', color: '#fff', width: '100%' }}>+ Thêm địa chỉ mới</Button>
            </div>

            <div style={{ flex: '2 1 400px' }}>
              {loadingAddresses ? (
                <Skeleton active paragraph={{ rows: 3 }} />
              ) : addresses.length === 0 ? (
                <div style={{ display: 'flex', gap: 32, alignItems: 'center' }}>
                  <div style={{ width: 160, height: 120, position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
                    <EnvironmentFilled style={{ fontSize: 60, color: '#1677ff', position: 'absolute', top: 10 }} />
                    <div style={{ width: '100%', height: 40, backgroundColor: '#e0f2fe', borderRadius: '50%' }}></div>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Chưa có địa chỉ nào</h3>
                    <p style={{ color: '#64748b', fontSize: 14, marginBottom: 16, maxWidth: 300 }}>Hãy thêm địa chỉ giao hàng đầu tiên để tiết kiệm thời gian khi thanh toán.</p>
                    <a href="#" style={{ color: '#1677ff', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}><InfoCircleOutlined /> Tìm hiểu cách thêm địa chỉ</a>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {addresses.map(addr => (
                    <div key={addr.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between' }}>
                      <div style={{ flex: '1 1 300px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, color: '#0f172a', fontSize: 15 }}>{addr.receiverName}</span>
                          <span style={{ color: '#cbd5e1' }}>|</span>
                          <span style={{ color: '#64748b', fontSize: 14 }}>{addr.phone}</span>
                          {addr.isDefault && <Tag color="blue" style={{ borderRadius: 100, border: 'none', fontWeight: 600, padding: '0 8px' }}>Mặc định</Tag>}
                          <Tag style={{ borderRadius: 100, border: '1px solid #e2e8f0', color: '#64748b', backgroundColor: '#f8fafc' }}>{addr.label}</Tag>
                        </div>
                        <div style={{ color: '#475569', fontSize: 14 }}>{addr.addressLine}</div>
                        {addr.provinceName && <div style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>{addr.wardName}, {addr.districtName}, {addr.provinceName}</div>}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                        <div style={{ display: 'flex', gap: 16 }}>
                          <Button type="text" onClick={() => openEditAddressModal(addr)} icon={<EditOutlined />} style={{ color: '#1677ff', padding: 0 }}>Cập nhật</Button>
                          <Popconfirm title="Bạn có chắc chắn muốn xóa địa chỉ này?" onConfirm={() => handleDeleteAddress(addr.id)}>
                            <Button type="text" danger icon={<DeleteOutlined />} style={{ padding: 0 }}>Xóa</Button>
                          </Popconfirm>
                        </div>
                        {!addr.isDefault && (
                          <Button 
                            onClick={() => handleSetDefaultAddress(addr.id)} 
                            icon={<StarOutlined />} 
                            size="small"
                            style={{ borderRadius: 100, fontSize: 12, borderColor: '#cbd5e1' }}
                          >
                            Đặt mặc định
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        title={editingAddress ? "Cập nhật địa chỉ" : "Thêm địa chỉ mới"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={handleSaveAddress}
        confirmLoading={savingAddress}
        okText="Lưu địa chỉ"
        cancelText="Hủy"
        centered
        width={600}
      >
        <Form layout="vertical" form={form} style={{ marginTop: 20 }}>
          <Form.Item name="label" label="Loại địa chỉ" initialValue="Nhà riêng" rules={[{ required: true, message: 'Vui lòng chọn loại địa chỉ' }]}>
            <Select>
              <Select.Option value="Nhà riêng">Nhà riêng</Select.Option>
              <Select.Option value="Văn phòng">Văn phòng</Select.Option>
              <Select.Option value="Khác">Khác</Select.Option>
            </Select>
          </Form.Item>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <Form.Item name="receiverName" label="Họ và tên người nhận" rules={[{ required: true, message: 'Vui lòng nhập tên người nhận' }]}>
              <Input placeholder="Nhập họ và tên" />
            </Form.Item>
            <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}>
              <Input placeholder="Nhập số điện thoại" />
            </Form.Item>
          </div>
          <Form.Item name="addressLine" label="Địa chỉ cụ thể (Số nhà, tên đường...)" rules={[{ required: true, message: 'Vui lòng nhập địa chỉ cụ thể' }]}>
            <Input.TextArea rows={3} placeholder="Ví dụ: 123 Đường Nguyễn Trãi, Phường Bến Thành" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AccountPage;
