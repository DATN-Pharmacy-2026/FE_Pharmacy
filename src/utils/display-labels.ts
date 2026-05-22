type NamedEntity = {
  id?: string;
  code?: string;
  name?: string;
  sku?: string;
  email?: string;
  fullName?: string;
  batchCode?: string;
  expiryDate?: string;
};

export const shortId = (id?: string) => {
  if (!id) return '-';
  return id.length > 8 ? `${id.slice(0, 8)}...` : id;
};

export const formatBranchLabel = (branch?: NamedEntity | null) => {
  if (!branch) return 'Chưa xác định chi nhánh';
  if (branch.code && branch.name) return `${branch.code} - ${branch.name}`;
  return branch.name || branch.code || shortId(branch.id);
};

export const formatWarehouseLabel = (
  warehouse?: NamedEntity | null,
  branchName?: string,
) => {
  if (!warehouse) return 'Chưa xác định kho';
  const main = warehouse.code && warehouse.name
    ? `${warehouse.code} - ${warehouse.name}`
    : warehouse.name || warehouse.code || shortId(warehouse.id);
  return branchName ? `${main} (${branchName})` : main;
};

export const formatProductLabel = (product?: NamedEntity | null, price?: number) => {
  if (!product) return '-';
  const prefix = product.sku ? `${product.sku} - ` : '';
  const base = `${prefix}${product.name || shortId(product.id)}`;
  return typeof price === 'number' ? `${base} - ${price.toLocaleString('vi-VN')}đ` : base;
};

export const formatUserLabel = (user?: NamedEntity | null) => {
  if (!user) return '-';
  if (user.fullName && user.email) return `${user.fullName} - ${user.email}`;
  return user.email || user.fullName || shortId(user.id);
};

export const formatRoleLabel = (role?: NamedEntity | null) => {
  if (!role) return '-';
  return role.name || role.code || shortId(role.id);
};

export const formatBatchLabel = (batch?: NamedEntity | null) => {
  if (!batch) return '-';
  if (batch.batchCode && batch.expiryDate) {
    const date = new Date(batch.expiryDate).toLocaleDateString('vi-VN');
    return `${batch.batchCode} - HSD ${date}`;
  }
  return batch.batchCode || shortId(batch.id);
};

