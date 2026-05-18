const ACCESS_TOKEN_KEY = 'pharmacy_access_token';
const REFRESH_TOKEN_KEY = 'pharmacy_refresh_token';
const SELECTED_BRANCH_ID_KEY = 'pharmacy_selected_branch_id';
const SELECTED_WAREHOUSE_ID_KEY = 'pharmacy_selected_warehouse_id';

export const storage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (token: string) => localStorage.setItem(ACCESS_TOKEN_KEY, token),
  removeAccessToken: () => localStorage.removeItem(ACCESS_TOKEN_KEY),

  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  removeRefreshToken: () => localStorage.removeItem(REFRESH_TOKEN_KEY),

  getSelectedBranchId: () => localStorage.getItem(SELECTED_BRANCH_ID_KEY),
  setSelectedBranchId: (id: string) => localStorage.setItem(SELECTED_BRANCH_ID_KEY, id),
  removeSelectedBranchId: () => localStorage.removeItem(SELECTED_BRANCH_ID_KEY),

  getSelectedWarehouseId: () => localStorage.getItem(SELECTED_WAREHOUSE_ID_KEY),
  setSelectedWarehouseId: (id: string) => localStorage.setItem(SELECTED_WAREHOUSE_ID_KEY, id),
  removeSelectedWarehouseId: () => localStorage.removeItem(SELECTED_WAREHOUSE_ID_KEY),

  clearAuth: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(SELECTED_BRANCH_ID_KEY);
    localStorage.removeItem(SELECTED_WAREHOUSE_ID_KEY);
  },

  clearContext: () => {
    localStorage.removeItem(SELECTED_BRANCH_ID_KEY);
    localStorage.removeItem(SELECTED_WAREHOUSE_ID_KEY);
  }
};
