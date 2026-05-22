import { branchApi } from '@services/operation/operation.api';
import type { Branch } from '@services/operation/operation.types';
export const PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE =
  'Thong tin ton kho theo nha thuoc chua ho tro trong ban demo nay.';

const normalizeText = (value?: string) => (value || '').toLowerCase();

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
    return branches.filter((branch) => inferRegion(branch) === region);
  },
  regionOf(branch: Branch) {
    return inferRegion(branch);
  },
};
