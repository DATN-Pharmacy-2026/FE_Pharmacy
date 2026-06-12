import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService, PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { useSeo } from '@hooks/useSeo';
import { AppButton, EmptyState, LoadingState } from '@components/common';
import { Store, MapPin, Clock, SlidersHorizontal, Map, Building2, Search, MapPinned, ChevronDown, Navigation, LocateFixed, Plus } from 'lucide-react';

const StoresPage: React.FC = () => {
  useSeo('Hệ thống nhà thuốc | PharmPlus', 'Tìm chi nhánh gần bạn và kiểm tra tình trạng còn hàng.');
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('productId') || '';
  const { selectedRegion, setSelectedRegion, selectedBranchId, setSelectedBranchId } = usePublicSession();
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [items, setItems] = useState<Branch[]>([]);
  const [displayLimit, setDisplayLimit] = useState(3);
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
        setError('Danh sách nhà thuốc công khai chưa hỗ trợ trong demo.');
      } finally {
        setLoading(false);
      }
    };
    setDisplayLimit(3); // Reset display limit when region changes
    void load();
  }, [selectedRegion]);

  const selectedBranch = items.find(b => b.id === selectedBranchId);

  return (
    <div data-testid="public-stores-page" className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
      
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Filters Card */}
          <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2 text-[#0F172A]">
              <LocateFixed className="h-5 w-5 text-[#0B5FFF]" />
              <h2 className="text-base font-bold">Chọn khu vực</h2>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  data-testid="public-store-region-filter"
                  className="w-full appearance-none rounded-[10px] border border-slate-200 bg-[#F8FAFC] py-2.5 !pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-[#0B5FFF] focus:bg-white"
                  value={selectedRegion || 'all'}
                  onChange={(e) => setSelectedRegion(e.target.value === 'all' ? '' : e.target.value)}
                >
                  <option value="all">Tất cả khu vực</option>
                  <option value="hcm">TP. Hồ Chí Minh</option>
                  <option value="hn">Hà Nội</option>
                  <option value="dn">Đà Nẵng</option>
                  <option value="other">Khu vực khác</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              
              <div className="relative flex-1">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  data-testid="public-store-district-filter"
                  className="w-full appearance-none rounded-[10px] border border-slate-200 bg-[#F8FAFC] py-2.5 !pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-[#0B5FFF] focus:bg-white"
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                >
                  {districtOptions.map((district) => (
                    <option key={district} value={district}>{district === 'all' ? 'Tất cả quận/huyện' : district}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              
              <AppButton type="button" variant="outline" className="shrink-0 gap-2 font-bold border-slate-200 text-slate-700 bg-white hover:bg-slate-50">
                <SlidersHorizontal size={16} />
                Lọc
              </AppButton>
            </div>
          </div>

          {/* Error & Alerts */}
          {productId && <div data-testid="public-nearest-branch-stock" className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">{PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE}</div>}
          {error && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</div>}

          {/* Store List */}
          <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
              <Building2 className="h-5 w-5 text-[#0B5FFF]" />
              <h2 className="text-base font-bold text-[#0F172A]">Danh sách chi nhánh</h2>
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
                {items.length} chi nhánh
              </span>
            </div>

            {loading ? (
              <LoadingState message="Đang tải danh sách chi nhánh..." />
            ) : (
              <div data-testid="public-store-list" className="space-y-4">
                {items.slice(0, displayLimit).map((x) => {
                  const isSelected = selectedBranchId === x.id;
                  return (
                    <div 
                      data-testid="public-store-card" 
                      key={x.id} 
                      className={`flex flex-col sm:flex-row sm:items-start gap-4 rounded-[14px] border p-4 transition-all ${
                        isSelected ? 'border-[#0B5FFF] bg-[#F5F9FF] ring-1 ring-[#0B5FFF]' : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#0B5FFF] text-white shadow-sm">
                        <Store className="h-6 w-6" />
                      </div>
                      
                      <div className="flex-1 space-y-1.5">
                        <h3 className="text-base font-bold text-[#0F172A]">{x.name}</h3>
                        <div className="flex items-start gap-2 text-sm text-[#475569]">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{x.address || 'Đang cập nhật địa chỉ'}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#059669]">
                            <Clock className="h-3 w-3" />
                            Mở cửa: 07:00 - 22:00
                          </span>
                          {productId && (
                            <span className='inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600'>
                              {PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="mt-3 sm:mt-0 sm:shrink-0 sm:self-center">
                        <AppButton
                          type="button"
                          data-testid="public-select-pickup-branch"
                          className={`w-full sm:w-auto rounded-full font-bold ${
                            isSelected 
                              ? '!bg-[#0B5FFF] !text-white' 
                              : '!bg-[#F1F5F9] !text-[#0F172A] hover:!bg-[#E2E8F0]'
                          }`}
                          onClick={() => setSelectedBranchId(x.id)}
                        >
                          {isSelected ? 'Đang chọn' : 'Chọn chi nhánh này'}
                        </AppButton>
                      </div>
                    </div>
                  );
                })}
                
                {items.length === 0 && !error && (
                  <div className="py-8">
                    <EmptyState title="Chưa có chi nhánh" description="Không có dữ liệu chi nhánh cho khu vực đã chọn." />
                  </div>
                )}
                
                {items.length > displayLimit && (
                  <div className="mt-6 flex justify-center border-t border-slate-100 pt-6">
                    <AppButton type="button" variant="outline" className="rounded-full border-slate-200 text-[#0B5FFF] font-bold hover:bg-[#F5F9FF]" onClick={() => setDisplayLimit(prev => prev + 5)}>
                      Xem thêm chi nhánh <ChevronDown className="ml-1 h-4 w-4" />
                    </AppButton>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          
          {/* Selected Branch Card */}
          <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2 text-[#0F172A]">
              <Store className="h-5 w-5 text-[#0B5FFF]" />
              <h2 className="text-base font-bold">Chọn chi nhánh nhận hàng</h2>
            </div>
            <p className="mb-4 text-xs text-slate-500">Chọn chi nhánh để kiểm tra tồn kho thực tế.</p>
            
            <div className="relative mb-4">
              <select
                data-testid="public-pickup-branch-selector"
                className="w-full appearance-none rounded-[10px] border border-slate-200 bg-white py-2.5 pl-3 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-[#0B5FFF]"
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
              >
                <option value="">Chọn chi nhánh nhận</option>
                {items.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {selectedBranch && (
              <div className="rounded-[12px] bg-[#F5F9FF] p-4 border border-[#D6E6FF]">
                <div className="flex gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#0B5FFF] text-white">
                    <Store className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0F172A] text-sm">{selectedBranch.name}</h4>
                    <p className="mt-1 text-xs text-[#475569] flex items-start gap-1">
                      <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-slate-400" />
                      {selectedBranch.address || 'Đang cập nhật địa chỉ'}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#059669] flex items-center gap-1">
                       <Clock className="h-3 w-3" /> Mở cửa: 07:00 - 22:00
                    </p>
                  </div>
                </div>
              </div>
            )}
            {!selectedBranch && (
              <div className="rounded-[12px] bg-slate-50 p-4 border border-dashed border-slate-200 text-center">
                 <p className="text-sm text-slate-500">Chưa có chi nhánh nào được chọn.</p>
              </div>
            )}
          </div>

          {/* Map Section */}
          <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-[#0F172A]">
              <Map className="h-5 w-5 text-[#0B5FFF]" />
              <h2 className="text-base font-bold">Bản đồ chi nhánh</h2>
            </div>
            <p className="mb-4 text-xs text-slate-500">Tính năng bản đồ sẽ được cập nhật sau.</p>
            
            <div className="relative flex h-[200px] w-full items-center justify-center overflow-hidden rounded-[12px] bg-slate-50 border border-slate-100">
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>
              <div className="relative z-10 flex flex-col items-center justify-center">
                <MapPinned className="h-12 w-12 text-[#0B5FFF] drop-shadow-md" />
                <div className="mt-2 h-1.5 w-8 rounded-full bg-slate-300 blur-[2px]"></div>
                <div className="mt-4 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm border border-slate-200">
                  {selectedBranch ? selectedBranch.name : 'Vị trí chi nhánh'}
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default StoresPage;
