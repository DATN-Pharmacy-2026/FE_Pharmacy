import React, { createContext, useReducer, useCallback, ReactNode, useEffect } from 'react';
import { AuthUser } from '@services/auth/auth.types';
import { 
  BranchOption, 
  WarehouseOption, 
  BranchWarehouseContextState 
} from '@types/branch-context.types';
import { 
  mapBranchAccessToOptions, 
  mapWarehouseAccessToOptions,
  mapScopeBranchesToOptions,
  mapScopeWarehousesToOptions,
  isBranchAllowed,
  isWarehouseAllowed,
  getDefaultBranch,
  getFirstWarehouse
} from '@utils/branch-context';
import { storage } from '@utils/storage';

type BranchContextAction =
  | { type: 'INITIALIZE'; payload: { branches: BranchOption[]; warehouses: WarehouseOption[]; selectedBranchId: string | null; selectedWarehouseId: string | null } }
  | { type: 'SET_BRANCH'; payload: string }
  | { type: 'SET_WAREHOUSE'; payload: string }
  | { type: 'CLEAR' };

interface BranchContextType extends BranchWarehouseContextState {
  setSelectedBranch: (id: string) => void;
  setSelectedWarehouse: (id: string) => void;
  initializeFromUser: (user: AuthUser) => void;
  clearContext: () => void;
}

const initialState: BranchWarehouseContextState = {
  selectedBranchId: null,
  selectedWarehouseId: null,
  branches: [],
  warehouses: [],
  isReady: false,
};

function branchContextReducer(state: BranchWarehouseContextState, action: BranchContextAction): BranchWarehouseContextState {
  switch (action.type) {
    case 'INITIALIZE':
      return {
        ...action.payload,
        isReady: true,
      };
    case 'SET_BRANCH':
      return { ...state, selectedBranchId: action.payload };
    case 'SET_WAREHOUSE':
      return { ...state, selectedWarehouseId: action.payload };
    case 'CLEAR':
      return { ...initialState };
    default:
      return state;
  }
}

export const BranchContext = createContext<BranchContextType | undefined>(undefined);

export const BranchProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(branchContextReducer, initialState);

  const initializeFromUser = useCallback((user: AuthUser) => {
    const branches =
      user.scope?.branches?.length
        ? mapScopeBranchesToOptions(user.scope.branches)
        : mapBranchAccessToOptions(user.branchAccess || []);
    const warehouses =
      user.scope?.warehouses?.length
        ? mapScopeWarehousesToOptions(user.scope.warehouses)
        : mapWarehouseAccessToOptions(user.warehouseAccess || []);

    let selectedBranchId = storage.getSelectedBranchId();
    let selectedWarehouseId = storage.getSelectedWarehouseId();

    // Validate or Auto-select Branch
    if (!selectedBranchId || !isBranchAllowed(branches, selectedBranchId)) {
      const defaultBranch = user.scope?.defaultBranchId
        ? branches.find((branch) => branch.id === user.scope?.defaultBranchId) ?? null
        : getDefaultBranch(branches);
      selectedBranchId = defaultBranch?.id || null;
    }

    // Validate or Auto-select Warehouse
    if (!selectedWarehouseId || !isWarehouseAllowed(warehouses, selectedWarehouseId)) {
      const defaultWarehouse = user.scope?.defaultWarehouseId
        ? warehouses.find((warehouse) => warehouse.id === user.scope?.defaultWarehouseId) ?? null
        : getFirstWarehouse(warehouses);
      selectedWarehouseId = defaultWarehouse?.id || null;
    }

    // Persist valid selections
    if (selectedBranchId) storage.setSelectedBranchId(selectedBranchId);
    if (selectedWarehouseId) storage.setSelectedWarehouseId(selectedWarehouseId);

    dispatch({
      type: 'INITIALIZE',
      payload: {
        branches,
        warehouses,
        selectedBranchId,
        selectedWarehouseId,
      },
    });
  }, []);

  const setSelectedBranch = (id: string) => {
    if (isBranchAllowed(state.branches, id)) {
      storage.setSelectedBranchId(id);
      dispatch({ type: 'SET_BRANCH', payload: id });
    }
  };

  const setSelectedWarehouse = (id: string) => {
    if (isWarehouseAllowed(state.warehouses, id)) {
      storage.setSelectedWarehouseId(id);
      dispatch({ type: 'SET_WAREHOUSE', payload: id });
    }
  };

  const clearContext = useCallback(() => {
    storage.clearContext();
    dispatch({ type: 'CLEAR' });
  }, []);

  return (
    <BranchContext.Provider value={{ ...state, setSelectedBranch, setSelectedWarehouse, initializeFromUser, clearContext }}>
      {children}
    </BranchContext.Provider>
  );
};
