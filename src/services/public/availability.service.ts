import { branchApi, publicInventoryApi } from '@services/operation/operation.api';
import type { Branch } from '@services/operation/operation.types';
export const PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE =
  'Chọn chi nhánh để kiểm tra tồn kho thực tế.';
export type BranchAvailabilityStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

const normalizeText = (value?: string) =>
  (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

const inferRegion = (branch: Branch): string => {
  const text = `${normalizeText(branch.name)} ${normalizeText(branch.address)}`;
  if (text.includes('ha noi')) return 'hn';
  if (text.includes('da nang')) return 'dn';
  if (text.includes('hcm') || text.includes('ho chi minh') || text.includes('sai gon')) return 'hcm';
  return 'other';
};

export const availabilityService = {
  async listBranches(region?: string) {
    const res = await branchApi.list({ page: 1, limit: 100 });
    const branches = (res.items || []).filter((item) => item.isActive !== false);
    if (!region || region === 'all') return branches;
    const filtered = branches.filter((branch) => inferRegion(branch) === region);
    // Fallback for inconsistent branch addresses in demo data.
    return filtered.length ? filtered : branches;
  },
  regionOf(branch: Branch) {
    return inferRegion(branch);
  },
  async availabilityFor(productId: string, branchId: string, quantity = 1): Promise<{
    status: BranchAvailabilityStatus;
    availableQty: number;
    available: boolean;
  }> {
    const result = await publicInventoryApi.availability({ productId, branchId, quantity });
    const status: BranchAvailabilityStatus =
      result.availableQty <= 0
        ? 'OUT_OF_STOCK'
        : result.availableQty <= 10
          ? 'LOW_STOCK'
          : 'IN_STOCK';
    return {
      status,
      availableQty: result.availableQty,
      available: result.available,
    };
  },
};

export const toAvailabilityLabel = (status: BranchAvailabilityStatus): string => {
  if (status === 'OUT_OF_STOCK') return 'Hết hàng';
  if (status === 'LOW_STOCK') return 'Sap het';
  return 'Còn hàng';
};
