import React, { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

const PUBLIC_BRANCH_KEY = 'pharmacy_public_branch_id';
const PUBLIC_REGION_KEY = 'pharmacy_public_region';

interface PublicSessionContextValue {
  selectedRegion: string;
  selectedBranchId: string;
  pickupBranchId: string;
  setSelectedRegion: (value: string) => void;
  setSelectedBranchId: (value: string) => void;
  setPickupBranchId: (value: string) => void;
}

const PublicSessionContext = createContext<PublicSessionContextValue | undefined>(undefined);

const read = (key: string, fallback = '') => localStorage.getItem(key) ?? fallback;

export const PublicSessionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedRegion, setSelectedRegionState] = useState(() => read(PUBLIC_REGION_KEY, ''));
  const [selectedBranchId, setSelectedBranchIdState] = useState(() => read(PUBLIC_BRANCH_KEY, ''));
  const [pickupBranchId, setPickupBranchIdState] = useState(() => read('pharmacy_public_pickup_branch_id', ''));

  const setSelectedRegion = (value: string) => {
    setSelectedRegionState(value);
    if (value) localStorage.setItem(PUBLIC_REGION_KEY, value);
    else localStorage.removeItem(PUBLIC_REGION_KEY);
  };

  const setSelectedBranchId = (value: string) => {
    setSelectedBranchIdState(value);
    if (value) localStorage.setItem(PUBLIC_BRANCH_KEY, value);
    else localStorage.removeItem(PUBLIC_BRANCH_KEY);
  };
  const setPickupBranchId = (value: string) => {
    setPickupBranchIdState(value);
    if (value) localStorage.setItem('pharmacy_public_pickup_branch_id', value);
    else localStorage.removeItem('pharmacy_public_pickup_branch_id');
  };

  const value = useMemo(
    () => ({ selectedRegion, selectedBranchId, pickupBranchId, setSelectedRegion, setSelectedBranchId, setPickupBranchId }),
    [selectedRegion, selectedBranchId, pickupBranchId],
  );

  return <PublicSessionContext.Provider value={value}>{children}</PublicSessionContext.Provider>;
};

export const usePublicSession = () => {
  const context = useContext(PublicSessionContext);
  if (!context) {
    throw new Error('usePublicSession must be used within PublicSessionProvider');
  }
  return context;
};
