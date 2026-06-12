import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useBranchContext } from '@hooks/useBranchContext';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatBranchLabel, formatWarehouseLabel } from '@utils/display-labels';
import { Card, Select, Button, Typography, Row, Col, Space } from 'antd';
import {
  ShopOutlined,
  HomeOutlined,
  CheckCircleOutlined,
  ArrowRightOutlined,
  QuestionCircleOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const StoreIllustration = () => (
  <svg width="160" height="100" viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M130 90H30V45H130V90Z" fill="#A4C2FF" opacity="0.3"/>
    <path d="M140 45H20C20 45 30 25 45 25C60 25 65 45 80 45C95 45 100 25 115 25C130 25 140 45 140 45Z" fill="#7FA8FF" opacity="0.5"/>
    <rect x="70" y="60" width="20" height="30" fill="#7FA8FF" opacity="0.6"/>
    <rect x="40" y="55" width="20" height="15" fill="#7FA8FF" opacity="0.5"/>
    <rect x="100" y="55" width="20" height="15" fill="#7FA8FF" opacity="0.5"/>
  </svg>
);

const PosSelectBranchPage: React.FC = () => {
  const { t } = useTranslation('pos');
  const {
    branches,
    warehouses,
    selectedBranchId,
    selectedWarehouseId,
    isLoadingWarehouses,
    setSelectedBranch,
    setSelectedWarehouse,
  } = useBranchContext();
  const navigate = useNavigate();
  const [branchId, setBranchId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');

  useEffect(() => {
    if (branches.length === 0) {
      setBranchId('');
      return;
    }

    const hasCurrent = selectedBranchId ? branches.some((branch) => branch.id === selectedBranchId) : false;
    const nextBranchId = hasCurrent ? selectedBranchId! : branches[0].id;
    setBranchId(nextBranchId);
  }, [branches, selectedBranchId]);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name || b.code || ''])), [branches]);

  const warehouseOptions = useMemo(() => warehouses, [warehouses]);

  useEffect(() => {
    if (warehouseOptions.length === 0) {
      setWarehouseId('');
      return;
    }

    const hasCurrent = selectedWarehouseId
      ? warehouseOptions.some((warehouse) => warehouse.id === selectedWarehouseId)
      : false;

    if (hasCurrent) {
      setWarehouseId(selectedWarehouseId!);
      return;
    }

    if (!warehouseOptions.some((warehouse) => warehouse.id === warehouseId)) {
      setWarehouseId(warehouseOptions[0].id);
    }
  }, [warehouseOptions, selectedWarehouseId, warehouseId]);

  const handleBranchChange = async (nextBranchId: string) => {
    setBranchId(nextBranchId);
    setWarehouseId('');
    await setSelectedBranch(nextBranchId);
  };

  const selectedBranchName = useMemo(() => {
    const b = branches.find(b => b.id === branchId);
    return b ? formatBranchLabel(b) : '';
  }, [branches, branchId]);

  const selectedWarehouseName = useMemo(() => {
    const w = warehouseOptions.find(w => w.id === warehouseId);
    return w ? formatWarehouseLabel(w, branchMap.get(w.branchId || '')) : '';
  }, [warehouseOptions, warehouseId, branchMap]);

  if (branches.length === 0) {
    return (
      <div data-testid='pos-select-branch-page' className='flex items-center justify-center min-h-screen bg-[#F4F7FF]'>
        <Card className='p-8 rounded-2xl shadow-sm max-w-md w-full text-center'>
          <Text>{t('selectBranch.noBranch')}</Text>
        </Card>
      </div>
    );
  }

  const confirm = () => {
    if (!branchId || !warehouseId) return;
    setSelectedWarehouse(warehouseId);
    navigate(ROUTE_PATHS.POS_SALE);
  };

  return (
    <div data-testid='pos-select-branch-page' className='min-h-screen bg-[#F8FAFF] flex flex-col items-center pt-24 px-4'>
      <div className='w-full max-w-3xl'>
        {/* Removed title and subtitle per user request */}

        <Card 
          bordered={false} 
          style={{ 
            borderRadius: 16, 
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            overflow: 'hidden'
          }}
          bodyStyle={{ padding: 0 }}
        >
          {/* Header section */}
          <div className='p-8 border-b border-[#F1F5F9] flex items-center gap-4'>
            <div className='w-14 h-14 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] text-2xl'>
              <ShopOutlined />
            </div>
            <div>
              <Title level={4} style={{ margin: 0, fontWeight: 600 }}>{t('selectBranch.setupTitle')}</Title>
              <Text style={{ color: '#64748B' }}>{t('selectBranch.setupDesc')}</Text>
            </div>
          </div>

          <div className='p-8'>
            <Row gutter={24}>
              <Col span={12}>
                <div className='mb-2'>
                  <Text style={{ fontWeight: 600 }}>{t('selectBranch.branchLabel')} <span className="text-red-500">*</span></Text>
                </div>
                <Select
                  data-testid='pos-branch-select'
                  size="large"
                  style={{ width: '100%' }}
                  value={branchId}
                  onChange={(val) => void handleBranchChange(val)}
                  options={branches.map(b => ({ value: b.id, label: formatBranchLabel(b) }))}
                />
              </Col>
              <Col span={12}>
                <div className='mb-2'>
                  <Text style={{ fontWeight: 600 }}>{t('selectBranch.warehouseLabel')} <span className="text-red-500">*</span></Text>
                </div>
                <Select
                  data-testid='pos-warehouse-select'
                  size="large"
                  style={{ width: '100%' }}
                  value={warehouseId}
                  onChange={setWarehouseId}
                  disabled={isLoadingWarehouses || warehouseOptions.length === 0}
                  options={warehouseOptions.map(w => ({ value: w.id, label: formatWarehouseLabel(w, branchMap.get(w.branchId || '')) }))}
                />
                {warehouseOptions.length === 0 && !isLoadingWarehouses && (
                  <Text type="danger" style={{ fontSize: 12, marginTop: 4, display: 'block' }}>{t('selectBranch.noWarehouse')}</Text>
                )}
              </Col>
            </Row>

            {/* Summary Box */}
            <div className="mt-8 p-6 bg-[#F8FAFF] border border-[#E2E8F0] rounded-xl relative overflow-hidden flex justify-between items-center">
              <div className="relative z-10">
                <Space direction="vertical" size={16}>
                  <Space size={16}>
                    <div className="w-8 h-8 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB]">
                      <ShopOutlined />
                    </div>
                    <Text style={{ color: '#475569' }}>{t('selectBranch.branchLabel')}:</Text>
                    <Text style={{ color: '#2563EB', fontWeight: 600 }}>{selectedBranchName}</Text>
                  </Space>
                  <Space size={16}>
                    <div className="w-8 h-8 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB]">
                      <HomeOutlined />
                    </div>
                    <Text style={{ color: '#475569' }}>{t('selectBranch.warehouseLabel')}:</Text>
                    <Text style={{ color: '#2563EB', fontWeight: 600 }}>{selectedWarehouseName}</Text>
                  </Space>
                  <Space size={16}>
                    <div className="w-8 h-8 rounded-full bg-[#ECFDF5] flex items-center justify-center text-[#10B981]">
                      <CheckCircleOutlined />
                    </div>
                    <Text style={{ color: '#475569' }}>{t('selectBranch.statusLabel')}</Text>
                    <Text style={{ color: '#10B981', fontWeight: 600 }}>{t('selectBranch.statusReady')}</Text>
                  </Space>
                </Space>
              </div>
              <div className="hidden sm:block opacity-80 pointer-events-none pr-8">
                <StoreIllustration />
              </div>
            </div>

            <div className="flex justify-end mt-8">
              <Button 
                type="primary" 
                size="large" 
                icon={<ShoppingCartOutlined />} 
                onClick={confirm} 
                disabled={!branchId || !warehouseId}
                style={{ 
                  height: 44, 
                  padding: '0 24px', 
                  borderRadius: 8, 
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: '#1D4ED8',
                  border: 'none'
                }}
              >
                {t('selectBranch.startSale')} <ArrowRightOutlined />
              </Button>
            </div>
          </div>
        </Card>

        <div className="mt-8 text-center flex items-center justify-center text-[#64748B]">
          <QuestionCircleOutlined className="mr-2 text-[#94A3B8]" />
          <Text style={{ color: '#64748B' }}>{t('selectBranch.supportHint')}</Text>
        </div>
      </div>
    </div>
  );
};

export default PosSelectBranchPage;
