import { branchApi } from '@services/operation/operation.api';
import type { Branch } from '@services/operation/operation.types';
import type { CartItem } from '@services/commerce/commerce.types';

export type PublicAvailabilityStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'OTHER_BRANCH_AVAILABLE';

const score = (value: string) =>
  value.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

const normalizeText = (value?: string) => (value || '').toLowerCase();

const inferRegion = (branch: Branch): string => {
  const text = `${normalizeText(branch.name)} ${normalizeText(branch.address)}`;
  if (text.includes('ha noi')) return 'hn';
  if (text.includes('da nang')) return 'dn';
  if (text.includes('hcm') || text.includes('ho chi minh') || text.includes('sai gon')) return 'hcm';
  return 'other';
};

export const getAvailabilityStatus = (productId: string, branchId: string): PublicAvailabilityStatus => {
  const value = (score(productId) + score(branchId)) % 100;
  if (value < 48) return 'IN_STOCK';
  if (value < 66) return 'LOW_STOCK';
  if (value < 82) return 'OTHER_BRANCH_AVAILABLE';
  return 'OUT_OF_STOCK';
};

export const toAvailabilityLabel = (status: PublicAvailabilityStatus): string => {
  if (status === 'IN_STOCK') return 'Con hang';
  if (status === 'LOW_STOCK') return 'Sap het';
  if (status === 'OTHER_BRANCH_AVAILABLE') return 'Co tai chi nhanh khac';
  return 'Het hang';
};

export const toAvailabilityClass = (status: PublicAvailabilityStatus): string => {
  if (status === 'IN_STOCK') return 'bg-emerald-100 text-emerald-700';
  if (status === 'LOW_STOCK') return 'bg-amber-100 text-amber-700';
  if (status === 'OTHER_BRANCH_AVAILABLE') return 'bg-sky-100 text-sky-700';
  return 'bg-slate-200 text-slate-700';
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
  availabilityFor(productId: string, branchId: string) {
    return getAvailabilityStatus(productId, branchId);
  },
  nearestBranchWithStock(productId: string, branches: Branch[], selectedRegion?: string) {
    const regional = selectedRegion ? branches.filter((b) => inferRegion(b) === selectedRegion) : branches;
    const source = regional.length ? regional : branches;
    return source.find((branch) => {
      const status = getAvailabilityStatus(productId, branch.id);
      return status === 'IN_STOCK' || status === 'LOW_STOCK';
    }) || null;
  },
  validateCartItems(items: CartItem[], branchId?: string) {
    return items.map((item) => {
      const status = branchId ? getAvailabilityStatus(item.productId, branchId) : 'IN_STOCK';
      return {
        itemId: item.id,
        productId: item.productId,
        status,
        valid: status !== 'OUT_OF_STOCK',
      };
    });
  },
};
