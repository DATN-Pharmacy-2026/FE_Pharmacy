const ACCESS_TOKEN_KEY = 'pharmacy_access_token';
const REFRESH_TOKEN_KEY = 'pharmacy_refresh_token';
const SELECTED_BRANCH_ID_KEY = 'pharmacy_selected_branch_id';
const SELECTED_WAREHOUSE_ID_KEY = 'pharmacy_selected_warehouse_id';

const removeEverywhere = (key: string) => {
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
};

export const storage = {
  getAccessToken: () => sessionStorage.getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (token: string) => {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  },
  removeAccessToken: () => removeEverywhere(ACCESS_TOKEN_KEY),

  getRefreshToken: () => sessionStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  removeRefreshToken: () => removeEverywhere(REFRESH_TOKEN_KEY),

  getSelectedBranchId: () => sessionStorage.getItem(SELECTED_BRANCH_ID_KEY),
  setSelectedBranchId: (id: string) => {
    sessionStorage.setItem(SELECTED_BRANCH_ID_KEY, id);
    localStorage.removeItem(SELECTED_BRANCH_ID_KEY);
  },
  removeSelectedBranchId: () => removeEverywhere(SELECTED_BRANCH_ID_KEY),

  getSelectedWarehouseId: () => sessionStorage.getItem(SELECTED_WAREHOUSE_ID_KEY),
  setSelectedWarehouseId: (id: string) => {
    sessionStorage.setItem(SELECTED_WAREHOUSE_ID_KEY, id);
    localStorage.removeItem(SELECTED_WAREHOUSE_ID_KEY);
  },
  removeSelectedWarehouseId: () => removeEverywhere(SELECTED_WAREHOUSE_ID_KEY),

  clearAuth: () => {
    removeEverywhere(ACCESS_TOKEN_KEY);
    removeEverywhere(REFRESH_TOKEN_KEY);
    removeEverywhere(SELECTED_BRANCH_ID_KEY);
    removeEverywhere(SELECTED_WAREHOUSE_ID_KEY);
  },

  clearContext: () => {
    removeEverywhere(SELECTED_BRANCH_ID_KEY);
    removeEverywhere(SELECTED_WAREHOUSE_ID_KEY);
  }
};
