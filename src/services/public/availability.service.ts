import { branchApi } from '@services/operation/operation.api';
import type { Branch } from '@services/operation/operation.types';
export const PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE =
  'Thong tin ton kho theo nha thuoc chua ho tro trong ban demo nay.';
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
  availabilityFor(productId: string, branchId: string): BranchAvailabilityStatus {
    // Demo fallback: deterministic pseudo availability by product+branch pair.
    const key = `${productId}:${branchId}`;
    let hash = 0;
    for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
    if (hash % 7 === 0) return 'OUT_OF_STOCK';
    if (hash % 3 === 0) return 'LOW_STOCK';
    return 'IN_STOCK';
  },
};

export const toAvailabilityLabel = (status: BranchAvailabilityStatus): string => {
  if (status === 'OUT_OF_STOCK') return 'Het hang';
  if (status === 'LOW_STOCK') return 'Sap het';
  return 'Con hang';
};
