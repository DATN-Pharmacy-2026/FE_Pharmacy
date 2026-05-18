import React, { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useAuth } from '@hooks/useAuth';
import { useBranchContext } from '@hooks/useBranchContext';

const PosEntryPage: React.FC = () => {
  const { isAuthenticated, isLoadingCurrentUser } = useAuth();
  const {
    branches,
    warehouses,
    selectedBranchId,
    selectedWarehouseId,
    setSelectedBranch,
    setSelectedWarehouse,
  } = useBranchContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || isLoadingCurrentUser) return;

    const oneBranch = branches.length === 1;
    const oneWarehouse = warehouses.length === 1;

    if (!selectedBranchId && oneBranch) {
      setSelectedBranch(branches[0].id);
    }
    if (!selectedWarehouseId && oneWarehouse) {
      setSelectedWarehouse(warehouses[0].id);
    }

    const nextBranchId = selectedBranchId || (oneBranch ? branches[0].id : null);
    const nextWarehouseId = selectedWarehouseId || (oneWarehouse ? warehouses[0].id : null);

    if (nextBranchId && nextWarehouseId) {
      navigate(ROUTE_PATHS.POS_SALE, { replace: true });
      return;
    }

    navigate(ROUTE_PATHS.POS_SELECT_BRANCH, { replace: true });
  }, [
    isAuthenticated,
    isLoadingCurrentUser,
    branches,
    warehouses,
    selectedBranchId,
    selectedWarehouseId,
    setSelectedBranch,
    setSelectedWarehouse,
    navigate,
  ]);

  if (!isAuthenticated) {
    return <Navigate to={`${ROUTE_PATHS.POS_LOGIN}?redirect=${encodeURIComponent(ROUTE_PATHS.POS)}`} replace />;
  }

  return <div className="p-4">Đang xử lý phiên POS...</div>;
};

export default PosEntryPage;
