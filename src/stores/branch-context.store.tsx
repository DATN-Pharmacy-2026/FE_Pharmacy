import React, { createContext, useReducer, useCallback, ReactNode } from 'react';
import { AuthUser } from '@services/auth/auth.types';
import {
  BranchOption,
  WarehouseOption,
  BranchWarehouseContextState,
} from '@types/branch-context.types';
import {
  mapBranchAccessToOptions,
  mapWarehouseAccessToOptions,
  mapScopeBranchesToOptions,
  mapScopeWarehousesToOptions,
  isBranchAllowed,
  isWarehouseAllowed,
  getDefaultBranch,
  getFirstWarehouse,
} from '@utils/branch-context';
import { storage } from '@utils/storage';
import { isValidUuid } from '@utils/uuid';
import { branchApi, warehouseApi } from '@services/operation/operation.api';

type BranchContextAction =
  | {
      type: 'INITIALIZE';
      payload: {
        branches: BranchOption[];
        warehouses: WarehouseOption[];
        selectedBranchId: string | null;
        selectedWarehouseId: string | null;
      };
    }
  | { type: 'SET_BRANCH_LOADING'; payload: boolean }
  | { type: 'SET_WAREHOUSE_LOADING'; payload: boolean }
  | { type: 'SET_BRANCH_ERROR'; payload: string | null }
  | { type: 'SET_WAREHOUSE_ERROR'; payload: string | null }
  | { type: 'SET_BRANCH'; payload: string | null }
  | { type: 'SET_WAREHOUSE'; payload: string | null }
  | { type: 'SET_WAREHOUSES'; payload: WarehouseOption[] }
  | { type: 'CLEAR' };

interface BranchContextType extends BranchWarehouseContextState {
  setSelectedBranch: (id: string | null) => Promise<void>;
  setSelectedWarehouse: (id: string | null) => void;
  initializeFromUser: (user: AuthUser) => Promise<void>;
  loadBranches: () => Promise<void>;
  loadWarehouses: (branchId?: string | null) => Promise<void>;
  clearContext: () => void;
  resetInvalidContext: () => void;
}

const initialState: BranchWarehouseContextState = {
  selectedBranchId: null,
  selectedWarehouseId: null,
  branches: [],
  warehouses: [],
  isLoadingBranches: false,
  isLoadingWarehouses: false,
  branchError: null,
  warehouseError: null,
  isReady: false,
};

function branchContextReducer(
  state: BranchWarehouseContextState,
  action: BranchContextAction,
): BranchWarehouseContextState {
  switch (action.type) {
    case 'INITIALIZE':
      return {
        ...state,
        ...action.payload,
        isReady: true,
      };
    case 'SET_BRANCH_LOADING':
      return { ...state, isLoadingBranches: action.payload };
    case 'SET_WAREHOUSE_LOADING':
      return { ...state, isLoadingWarehouses: action.payload };
    case 'SET_BRANCH_ERROR':
      return { ...state, branchError: action.payload };
    case 'SET_WAREHOUSE_ERROR':
      return { ...state, warehouseError: action.payload };
    case 'SET_BRANCH':
      return { ...state, selectedBranchId: action.payload };
    case 'SET_WAREHOUSE':
      return { ...state, selectedWarehouseId: action.payload };
    case 'SET_WAREHOUSES':
      return { ...state, warehouses: action.payload };
    case 'CLEAR':
      return { ...initialState };
    default:
      return state;
  }
}

export const BranchContext = createContext<BranchContextType | undefined>(undefined);

export const BranchProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(branchContextReducer, initialState);

  const persistBranch = (id: string | null) => {
    if (id && isValidUuid(id)) storage.setSelectedBranchId(id);
    else storage.removeSelectedBranchId();
  };

  const persistWarehouse = (id: string | null) => {
    if (id && isValidUuid(id)) storage.setSelectedWarehouseId(id);
    else storage.removeSelectedWarehouseId();
  };

  const loadWarehouses = useCallback(
    async (branchId?: string | null) => {
      const scopedBranchId = branchId && isValidUuid(branchId) ? branchId : undefined;
      dispatch({ type: 'SET_WAREHOUSE_LOADING', payload: true });
      dispatch({ type: 'SET_WAREHOUSE_ERROR', payload: null });
      try {
        const res = await warehouseApi.list({ page: 1, limit: 100, branchId: scopedBranchId });
        const mapped = res.items.map((w) => ({
          id: w.id,
          code: w.code ?? undefined,
          name: w.name ?? undefined,
          branchId: w.branchId ?? undefined,
          status: w.isActive === false ? 'INACTIVE' : 'ACTIVE',
        }));

        dispatch({ type: 'SET_WAREHOUSES', payload: mapped });

        const currentWarehouse = storage.getSelectedWarehouseId();
        const validCurrent =
          currentWarehouse && isValidUuid(currentWarehouse) && isWarehouseAllowed(mapped, currentWarehouse)
            ? currentWarehouse
            : null;

        const nextWarehouseId = validCurrent ?? (mapped.length === 1 ? mapped[0].id : null);
        dispatch({ type: 'SET_WAREHOUSE', payload: nextWarehouseId });
        persistWarehouse(nextWarehouseId);
      } catch {
        dispatch({ type: 'SET_WAREHOUSES', payload: [] });
        dispatch({ type: 'SET_WAREHOUSE', payload: null });
        persistWarehouse(null);
        dispatch({ type: 'SET_WAREHOUSE_ERROR', payload: 'Không tải được danh sách kho.' });
      } finally {
        dispatch({ type: 'SET_WAREHOUSE_LOADING', payload: false });
      }
    },
    [],
  );

  const loadBranches = useCallback(async () => {
    dispatch({ type: 'SET_BRANCH_LOADING', payload: true });
    dispatch({ type: 'SET_BRANCH_ERROR', payload: null });
    try {
      const res = await branchApi.list({ page: 1, limit: 100 });
      const mapped: BranchOption[] = res.items.map((b) => ({
        id: b.id,
        code: b.code ?? undefined,
        name: b.name ?? undefined,
        isDefault: Boolean(b.isDefault),
        status: b.isActive === false ? 'INACTIVE' : 'ACTIVE',
        canAccessPOS: true,
        canManageInventory: true,
      }));

      const currentBranch = storage.getSelectedBranchId();
      const validCurrent =
        currentBranch && isValidUuid(currentBranch) && isBranchAllowed(mapped, currentBranch) ? currentBranch : null;
      const nextBranchId = validCurrent ?? (mapped.length === 1 ? mapped[0].id : getDefaultBranch(mapped)?.id ?? null);

      dispatch({
        type: 'INITIALIZE',
        payload: {
          branches: mapped,
          warehouses: state.warehouses,
          selectedBranchId: nextBranchId,
          selectedWarehouseId: state.selectedWarehouseId,
        },
      });

      persistBranch(nextBranchId);
      await loadWarehouses(nextBranchId);
    } catch {
      dispatch({ type: 'SET_BRANCH_ERROR', payload: 'Không tải được danh sách chi nhánh.' });
      dispatch({
        type: 'INITIALIZE',
        payload: {
          branches: [],
          warehouses: [],
          selectedBranchId: null,
          selectedWarehouseId: null,
        },
      });
      persistBranch(null);
      persistWarehouse(null);
    } finally {
      dispatch({ type: 'SET_BRANCH_LOADING', payload: false });
    }
  }, [loadWarehouses, state.selectedWarehouseId, state.warehouses]);

  const initializeFromUser = useCallback(
    async (user: AuthUser) => {
      dispatch({ type: 'SET_BRANCH_LOADING', payload: true });
      dispatch({ type: 'SET_WAREHOUSE_LOADING', payload: true });

      const scopedBranches =
        user.scope?.branches?.length
          ? mapScopeBranchesToOptions(user.scope.branches)
          : mapBranchAccessToOptions(user.branchAccess || []);

      const scopedWarehouses =
        user.scope?.warehouses?.length
          ? mapScopeWarehousesToOptions(user.scope.warehouses)
          : mapWarehouseAccessToOptions(user.warehouseAccess || []);

      let branches = scopedBranches;
      let warehouses = scopedWarehouses;

      const needBranchEnrichment = branches.some((b) => !b.name && !b.code);
      const needWarehouseEnrichment = warehouses.some((w) => !w.name && !w.code);

      try {
        if (needBranchEnrichment || branches.length === 0) {
          const all = await branchApi.list({ page: 1, limit: 100 });
          const allMapped = all.items.map((b) => ({
            id: b.id,
            code: b.code ?? undefined,
            name: b.name ?? undefined,
            isDefault: Boolean(b.isDefault),
            status: b.isActive === false ? 'INACTIVE' : 'ACTIVE',
            canAccessPOS: true,
            canManageInventory: true,
          }));

          branches = branches.length
            ? allMapped.filter((branch) => branches.some((scoped) => scoped.id === branch.id))
            : allMapped;
        }

        const currentBranchRaw = storage.getSelectedBranchId();
        const currentBranch = currentBranchRaw && isValidUuid(currentBranchRaw) ? currentBranchRaw : null;
        const selectedBranchId =
          currentBranch && isBranchAllowed(branches, currentBranch)
            ? currentBranch
            : user.scope?.defaultBranchId && isBranchAllowed(branches, user.scope.defaultBranchId)
              ? user.scope.defaultBranchId
              : branches.length === 1
                ? branches[0].id
                : getDefaultBranch(branches)?.id ?? null;

        if (needWarehouseEnrichment || warehouses.length === 0) {
          const allWarehouses = await warehouseApi.list({
            page: 1,
            limit: 100,
            branchId: selectedBranchId && isValidUuid(selectedBranchId) ? selectedBranchId : undefined,
          });
          const mappedWarehouses = allWarehouses.items.map((w) => ({
            id: w.id,
            code: w.code ?? undefined,
            name: w.name ?? undefined,
            branchId: w.branchId ?? undefined,
            status: w.isActive === false ? 'INACTIVE' : 'ACTIVE',
          }));

          warehouses = warehouses.length
            ? mappedWarehouses.filter((warehouse) => warehouses.some((scoped) => scoped.id === warehouse.id))
            : mappedWarehouses;
        }

        const currentWarehouseRaw = storage.getSelectedWarehouseId();
        const currentWarehouse = currentWarehouseRaw && isValidUuid(currentWarehouseRaw) ? currentWarehouseRaw : null;
        const selectedWarehouseId =
          currentWarehouse && isWarehouseAllowed(warehouses, currentWarehouse)
            ? currentWarehouse
            : user.scope?.defaultWarehouseId && isWarehouseAllowed(warehouses, user.scope.defaultWarehouseId)
              ? user.scope.defaultWarehouseId
              : warehouses.length === 1
                ? warehouses[0].id
                : getFirstWarehouse(warehouses)?.id ?? null;

        dispatch({
          type: 'INITIALIZE',
          payload: {
            branches,
            warehouses,
            selectedBranchId,
            selectedWarehouseId,
          },
        });

        persistBranch(selectedBranchId);
        persistWarehouse(selectedWarehouseId);

        if (selectedBranchId && isValidUuid(selectedBranchId)) {
          await loadWarehouses(selectedBranchId);
        } else {
          dispatch({ type: 'SET_WAREHOUSES', payload: [] });
          dispatch({ type: 'SET_WAREHOUSE', payload: null });
          persistWarehouse(null);
        }
      } catch {
        dispatch({
          type: 'INITIALIZE',
          payload: {
            branches,
            warehouses: [],
            selectedBranchId: branches.length === 1 ? branches[0].id : null,
            selectedWarehouseId: null,
          },
        });
        dispatch({ type: 'SET_BRANCH_ERROR', payload: 'Không tải được ngữ cảnh chi nhánh/kho.' });
      } finally {
        dispatch({ type: 'SET_BRANCH_LOADING', payload: false });
        dispatch({ type: 'SET_WAREHOUSE_LOADING', payload: false });
      }
    },
    [loadWarehouses],
  );

  const setSelectedBranch = useCallback(
    async (id: string | null) => {
      const nextBranchId = id && isValidUuid(id) && isBranchAllowed(state.branches, id) ? id : null;
      dispatch({ type: 'SET_BRANCH', payload: nextBranchId });
      persistBranch(nextBranchId);
      dispatch({ type: 'SET_WAREHOUSE', payload: null });
      persistWarehouse(null);
      await loadWarehouses(nextBranchId);
      window.dispatchEvent(new CustomEvent('branch:changed', { detail: { branchId: nextBranchId } }));
    },
    [loadWarehouses, state.branches],
  );

  const setSelectedWarehouse = useCallback(
    (id: string | null) => {
      const nextWarehouseId =
        id && isValidUuid(id) && isWarehouseAllowed(state.warehouses, id) ? id : null;
      dispatch({ type: 'SET_WAREHOUSE', payload: nextWarehouseId });
      persistWarehouse(nextWarehouseId);
      window.dispatchEvent(new CustomEvent('warehouse:changed', { detail: { warehouseId: nextWarehouseId } }));
    },
    [state.warehouses],
  );

  const clearContext = useCallback(() => {
    storage.clearContext();
    dispatch({ type: 'CLEAR' });
  }, []);

  const resetInvalidContext = useCallback(() => {
    const branchId = state.selectedBranchId;
    const warehouseId = state.selectedWarehouseId;

    if (!branchId || !isValidUuid(branchId) || !isBranchAllowed(state.branches, branchId)) {
      persistBranch(null);
      dispatch({ type: 'SET_BRANCH', payload: null });
    }

    if (!warehouseId || !isValidUuid(warehouseId) || !isWarehouseAllowed(state.warehouses, warehouseId)) {
      persistWarehouse(null);
      dispatch({ type: 'SET_WAREHOUSE', payload: null });
    }
  }, [state.branches, state.selectedBranchId, state.selectedWarehouseId, state.warehouses]);

  return (
    <BranchContext.Provider
      value={{
        ...state,
        setSelectedBranch,
        setSelectedWarehouse,
        initializeFromUser,
        loadBranches,
        loadWarehouses,
        clearContext,
        resetInvalidContext,
      }}
    >
      {children}
    </BranchContext.Provider>
  );
};
