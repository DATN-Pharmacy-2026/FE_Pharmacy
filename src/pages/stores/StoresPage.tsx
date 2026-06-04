import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService, PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { useSeo } from '@hooks/useSeo';
import { EmptyState, LoadingState } from '@components/common';

const StoresPage: React.FC = () => {
  useSeo('Hệ thống nhà thuốc | PharmPlus', 'Tìm chi nhánh gần bạn va kiem tra tinh trang con hang.');
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('productId') || '';
  const { selectedRegion, setSelectedRegion, selectedBranchId, setSelectedBranchId } = usePublicSession();
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [openLocationModal, setOpenLocationModal] = useState(false);
  const [items, setItems] = useState<Branch[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const districtOptions = useMemo(() => {
    switch (selectedRegion) {
      case 'hcm':
        return ['all', 'quan-1', 'quan-3', 'quan-7', 'thu-duc'];
      case 'hn':
        return ['all', 'ba-dinh', 'dong-da', 'cau-giay', 'nam-tu-liem'];
      case 'dn':
        return ['all', 'hai-chau', 'thanh-khe', 'son-tra'];
      default:
        return ['all', 'trung-tam', 'ngoai-thanh'];
    }
  }, [selectedRegion]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const branches = await availabilityService.listBranches(selectedRegion || 'all');
        setItems(branches);
      } catch {
        setError('Danh sach nha thuoc cong khai chua ho tro trong demo.');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [selectedRegion]);

  return (
    <div data-testid="public-stores-page" className="space-y-4">
      <div className="glass-card rounded-2xl p-4">
        <h1 className="text-2xl font-bold">Nhà thuốc / Cua hang</h1>
        <p className="mt-1 text-sm text-slate-600">Chọn khu vực để tìm chi nhánh gần bạn và ưu tiên chi nhánh còn hàng.</p>
      </div>
      <div className="public-inline">
        <button type="button" className="public-location-trigger" onClick={() => setOpenLocationModal(true)}>
          Chọn khu vực
        </button>
        <select
          data-testid="public-store-region-filter"
          className="rounded border border-slate-300 bg-white px-2 py-1 text-sm"
          value={selectedRegion || 'all'}
          onChange={(e) => setSelectedRegion(e.target.value === 'all' ? '' : e.target.value)}
        >
          <option value="all">Tất cả khu vực</option>
          <option value="hcm">TP.HCM</option>
          <option value="hn">Ha Noi</option>
          <option value="dn">Đà Nẵng</option>
          <option value="other">Khu vực khác</option>
        </select>
        <select
          data-testid="public-store-district-filter"
          className="rounded border border-slate-300 bg-white px-2 py-1 text-sm"
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
        >
          {districtOptions.map((district) => (
            <option key={district} value={district}>{district === 'all' ? 'Tat ca quan/huyen' : district}</option>
          ))}
        </select>
      </div>
      {openLocationModal && (
        <div className="public-location-modal-backdrop" role="dialog" aria-modal="true">
          <div className="public-location-modal">
            <h2 className="text-lg font-semibold text-slate-900">Chọn khu vực giao/nhan</h2>
            <p className="mt-1 text-sm text-slate-600">Thong tin nay giup uu tien chi nhanh con hang gan ban.</p>
            <div className="public-location-grid mt-3">
              <div>
                <label className="mb-1 block text-xs text-slate-600">Tinh/Thanh pho</label>
                <select
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-sm"
                  value={selectedRegion || 'all'}
                  onChange={(e) => setSelectedRegion(e.target.value === 'all' ? '' : e.target.value)}
                >
                  <option value="all">Tất cả khu vực</option>
                  <option value="hcm">TP.HCM</option>
                  <option value="hn">Ha Noi</option>
                  <option value="dn">Đà Nẵng</option>
                  <option value="other">Khu vực khác</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-600">Quan/Hủyen</label>
                <select
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-sm"
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                >
                  {districtOptions.map((district) => (
                    <option key={district} value={district}>{district === 'all' ? 'Tat ca quan/huyen' : district}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded border border-slate-300 px-3 py-2 text-sm" onClick={() => setOpenLocationModal(false)}>
                Đóng
              </button>
              <button type="button" className="brand-btn rounded px-3 py-2 text-sm font-semibold" onClick={() => setOpenLocationModal(false)}>
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
      {productId && <div data-testid="public-nearest-branch-stock" className="alert alert--info">{PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE}</div>}
      {error && <div className="alert alert--warning">{error}</div>}
      {loading ? <LoadingState message="Đang tải danh sách chi nhánh..." /> : (
      <div data-testid="public-store-list" className="public-branch-list">
        {items.map((x) => (
          <div data-testid="public-store-card" key={x.id} className={`public-branch-card ${selectedBranchId === x.id ? 'border-sky-400' : ''}`}>
            <div className="flex items-center justify-between">
              <div className="font-semibold">{x.name}</div>
              <button
                type="button"
                data-testid="public-select-pickup-branch"
                className="text-xs text-sky-700 underline"
                onClick={() => setSelectedBranchId(x.id)}
              >
                Chọn chi nhánh này
              </button>
            </div>
            <div className="text-sm text-slate-600">{x.address || '-'}</div>
            <div className="text-sm text-slate-600">{x.phone || '-'}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="public-branch-hours">Mở cửa: 07:00 - 22:00</span>
              {productId && <span className='public-branch-stock public-branch-stock--warning'>{PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE}</span>}
            </div>
          </div>
        ))}
        {items.length === 0 && !error && <EmptyState title="Chưa có chi nhánh" description="Không có dữ liệu chi nhánh cho khu vực đã chọn." />}
      </div>
      )}
      <section className="public-pickup-selector">
        <h2 className="text-sm font-semibold text-slate-900">Chọn chi nhánh nhận hàng</h2>
        <p className="mt-1 text-xs text-slate-600">{PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE}</p>
        <select
          data-testid="public-pickup-branch-selector"
          className="mt-2 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
          value={selectedBranchId}
          onChange={(e) => setSelectedBranchId(e.target.value)}
        >
          <option value="">Chọn chi nhánh nhận</option>
          {items.map((branch) => (
            <option key={branch.id} value={branch.id}>{branch.name}</option>
          ))}
        </select>
      </section>
    </div>
  );
};

export default StoresPage;
