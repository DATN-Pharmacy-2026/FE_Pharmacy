const ROLE_LABELS_VI: Record<string, string> = {
  SUPER_ADMIN: 'Quản trị viên cấp cao',
  ADMIN: 'Quản trị viên',
  COMPANY_ADMIN: 'Quản trị viên công ty',
  MANAGER: 'Quản lý',
  BRANCH_MANAGER: 'Quản lý chi nhánh',
  PHARMACIST: 'Dược sĩ',
  CASHIER: 'Thu ngân',
  STAFF: 'Nhân viên',
  POS_STAFF: 'Nhân viên POS',
  CUSTOMER: 'Khách hàng',
  CUSTOMER_SERVICE: 'Chăm sóc khách hàng',
  INVENTORY_MANAGER: 'Quản lý kho',
  REPORT_VIEWER: 'Xem báo cáo',
};

const AUDIT_SERVICE_LABELS: Record<string, string> = {
  'identity-service': 'Dịch vụ tài khoản',
  'operation-service': 'Dịch vụ vận hành',
  'commerce-service': 'Dịch vụ bán hàng',
  'reporting-setting-service': 'Dịch vụ báo cáo & cài đặt',
  'notification-service': 'Dịch vụ thông báo',
  'catalog-service': 'Dịch vụ sản phẩm',
  'inventory-service': 'Dịch vụ kho',
};

const AUDIT_MODULE_LABELS: Record<string, string> = {
  'notification-events': 'Sự kiện thông báo',
  notifications: 'Thông báo',
  'report-exports': 'Xuất báo cáo',
  reports: 'Báo cáo',
  'goods-receipt': 'Phiếu nhập kho',
  goods_receipt: 'Phiếu nhập kho',
  users: 'Người dùng',
  roles: 'Vai trò',
  permissions: 'Quyền',
  products: 'Sản phẩm',
  categories: 'Danh mục',
  brands: 'Thương hiệu',
  orders: 'Đơn hàng',
  payments: 'Thanh toán',
  'pos-orders': 'Đơn POS',
  pos_orders: 'Đơn POS',
  'pos-sessions': 'Ca bán hàng',
  pos_sessions: 'Ca bán hàng',
  receipts: 'Hóa đơn',
  inventory: 'Tồn kho',
  batches: 'Lô hàng',
  warehouses: 'Kho',
  branches: 'Chi nhánh',
  'chatbot-tickets': 'Ticket Chatbot',
  chatbot_tickets: 'Ticket Chatbot',
};

const AUDIT_ACTION_LABELS: Record<string, string> = {
  create: 'Tạo mới',
  update: 'Cập nhật',
  delete: 'Xóa',
  remove: 'Xóa',
  view: 'Xem',
  login: 'Đăng nhập',
  logout: 'Đăng xuất',
  generate: 'Tạo/Xuất',
  export: 'Xuất dữ liệu',
  import: 'Nhập dữ liệu',
  receive: 'Nhận hàng',
  cancel: 'Hủy',
  approve: 'Duyệt',
  reject: 'Từ chối',
  close: 'Đóng',
  open: 'Mở',
  assign: 'Gán',
  unassign: 'Bỏ gán',
  payment: 'Thanh toán',
  refund: 'Hoàn tiền',
};

const AUDIT_OBJECT_LABELS: Record<string, string> = {
  NotificationEvent: 'Sự kiện thông báo',
  ReportExport: 'Phiếu xuất báo cáo',
  ReportJob: 'Tác vụ báo cáo',
  User: 'Người dùng',
  Role: 'Vai trò',
  Product: 'Sản phẩm',
  Order: 'Đơn hàng',
  Payment: 'Thanh toán',
  PosOrder: 'Đơn POS',
  PosSession: 'Ca bán hàng',
  Receipt: 'Hóa đơn',
  GoodsReceipt: 'Phiếu nhập kho',
  Inventory: 'Tồn kho',
  Batch: 'Lô hàng',
  Warehouse: 'Kho',
  Branch: 'Chi nhánh',
};

const SYSTEM_ROLE_CODES = new Set(['SUPER_ADMIN', 'ADMIN', 'COMPANY_ADMIN']);

type MaybeRecord = Record<string, unknown>;
type RoleEntry = { code?: string; name?: string; label: string; key: string };

const isRecord = (value: unknown): value is MaybeRecord => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const normalizeToken = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
};

const startCase = (value: string): string =>
  value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (match) => match.toUpperCase());

const normalizeRoleCode = (value: unknown): string | null => {
  const token = normalizeToken(value);
  if (!token) return null;
  return token
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
};

const looksLikeRoleCode = (value: string): boolean => /^[A-Z0-9_]+$/.test(value);

const shortenId = (value: string): string => {
  if (value.length <= 16) return value;
  return `${value.slice(0, 8)}...${value.slice(-4)}`;
};

const pushRoleValue = (entries: Array<{ code?: string; name?: string; id?: string }>, value: unknown) => {
  const token = normalizeToken(value);
  if (!token) return;
  if (looksLikeRoleCode(token)) {
    entries.push({ code: normalizeRoleCode(token) ?? undefined });
    return;
  }
  entries.push({ name: token });
};

const pushRoleEntry = (entries: Array<{ code?: string; name?: string; id?: string }>, value: unknown) => {
  if (Array.isArray(value)) {
    value.forEach((item) => pushRoleEntry(entries, item));
    return;
  }

  if (isRecord(value)) {
    const nestedRole = isRecord(value.role) ? value.role : null;
    const code =
      normalizeRoleCode(value.code) ??
      normalizeRoleCode(value.roleCode) ??
      normalizeRoleCode(value.authority) ??
      normalizeRoleCode(nestedRole?.code) ??
      normalizeRoleCode(nestedRole?.roleCode);
    const name =
      normalizeToken(value.name) ??
      normalizeToken(value.roleName) ??
      normalizeToken(value.displayName) ??
      normalizeToken(nestedRole?.name) ??
      normalizeToken(nestedRole?.roleName);
    const id =
      normalizeToken(value.id) ??
      normalizeToken(value.roleId) ??
      normalizeToken(nestedRole?.id) ??
      normalizeToken(nestedRole?.roleId);

    if (code || name || id) {
      entries.push({ code: code ?? undefined, name: name ?? undefined, id: id ?? undefined });
      return;
    }
  }

  pushRoleValue(entries, value);
};

export const getRoleLabelVi = (roleCode?: string | null): string | null => {
  const normalized = normalizeRoleCode(roleCode);
  if (!normalized) return null;
  return ROLE_LABELS_VI[normalized] ?? null;
};

export const getFriendlyRoleName = (role: { code?: string; name?: string } | null | undefined): string => {
  if (!role) return '-';
  return getRoleLabelVi(role.code) ?? normalizeToken(role.name) ?? normalizeToken(role.code) ?? '-';
};

export const getUserRoleEntries = (user: unknown): RoleEntry[] => {
  if (!isRecord(user)) return [];

  const entries: Array<{ code?: string; name?: string; id?: string }> = [];
  pushRoleEntry(entries, user.primaryRole);
  pushRoleEntry(entries, user.roles);
  pushRoleEntry(entries, user.userRoles);
  pushRoleEntry(entries, user.role);
  pushRoleEntry(entries, user.roleCode);
  pushRoleEntry(entries, user.roleName);

  const seen = new Set<string>();
  const result: RoleEntry[] = [];
  entries.forEach((entry) => {
    const code = normalizeRoleCode(entry.code) ?? undefined;
    const name = normalizeToken(entry.name) ?? undefined;
    const label = getRoleLabelVi(code) ?? name ?? code ?? null;
    if (!label) return;
    const key = entry.id || code || name || label;
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ code, name, label, key });
  });
  return result;
};

export const getUserPrimaryRoleCode = (user: unknown): string | null => {
  const entries = getUserRoleEntries(user);
  return entries[0]?.code ?? null;
};

export const isSystemScopedUser = (user: unknown): boolean => {
  if (!isRecord(user)) return false;
  if (user.isSystemAdmin === true) return true;

  if (isRecord(user.scope) && user.scope.branchScopeMode === 'ALL') return true;

  const scope = normalizeRoleCode(user.scope);
  if (scope === 'SYSTEM' || scope === 'ADMIN') return true;

  return getUserRoleEntries(user).some((entry) => entry.code && SYSTEM_ROLE_CODES.has(entry.code));
};

export const getUserBranchLabel = (
  user: unknown,
  branchLookup?: Map<string, { name?: string; code?: string }>,
): string => {
  if (!isRecord(user)) return 'Chưa gán chi nhánh';
  if (isSystemScopedUser(user)) return 'Toàn hệ thống';

  const branchRecord = isRecord(user.branch) ? user.branch : null;
  const branchName =
    normalizeToken(user.branchName) ??
    normalizeToken(branchRecord?.name) ??
    normalizeToken(branchRecord?.branchName);
  if (branchName) return branchName;

  const branchCode =
    normalizeToken(user.branchCode) ??
    normalizeToken(branchRecord?.code) ??
    normalizeToken(branchRecord?.branchCode);
  if (branchCode) return branchCode;

  const branchId =
    normalizeToken(user.branchId) ??
    normalizeToken(branchRecord?.id) ??
    normalizeToken(branchRecord?.branchId);
  if (!branchId) return 'Chưa gán chi nhánh';

  const matchedBranch = branchLookup?.get(branchId);
  if (matchedBranch?.name) return matchedBranch.name;
  if (matchedBranch?.code) return matchedBranch.code;

  return shortenId(branchId);
};

export const isPosLocalUser = (user: unknown): boolean => {
  if (!isRecord(user)) return false;
  const email = normalizeToken(user.email)?.toLowerCase();
  return Boolean(email && /^pos-[^@\s]+@customer\.local$/.test(email));
};

export const getRoleUserCount = (roleCode: string | undefined, users: unknown[], roleName?: string): number | null => {
  const normalizedRoleCode = normalizeRoleCode(roleCode);
  const normalizedRoleName = normalizeToken(roleName);
  if (!normalizedRoleCode && !normalizedRoleName) return null;

  return users.reduce<number>((count, user) => {
    const hasMatch = getUserRoleEntries(user).some((entry) => (
      (normalizedRoleCode ? entry.code === normalizedRoleCode : false) ||
      (normalizedRoleName ? entry.name === normalizedRoleName || entry.label === normalizedRoleName : false)
    ));
    return hasMatch ? count + 1 : count;
  }, 0);
};

export const shortenIdentifier = (value: unknown): string => {
  const token = normalizeToken(value);
  if (!token) return '-';
  if (token.length <= 16) return token;
  return `${token.slice(0, 8)}...`;
};

export const getAuditServiceLabel = (serviceName: unknown): string => {
  const token = normalizeToken(serviceName);
  if (!token) return '-';
  return AUDIT_SERVICE_LABELS[token] || startCase(token);
};

export const getAuditModuleLabel = (moduleName: unknown): string => {
  const token = normalizeToken(moduleName);
  if (!token) return '-';
  return AUDIT_MODULE_LABELS[token] || startCase(token);
};

export const getAuditActionLabel = (action: unknown): string => {
  const token = normalizeToken(action);
  if (!token) return '-';
  return AUDIT_ACTION_LABELS[token.toLowerCase()] || startCase(token);
};

export const getAuditObjectPresentation = (entityType: unknown, entityId: unknown) => {
  const typeToken = normalizeToken(entityType);
  const idToken = normalizeToken(entityId);

  if (!typeToken && !idToken) {
    return { label: 'Không xác định', shortId: null };
  }

  if (typeToken && typeToken.includes(':') && !idToken) {
    const [compositeType, compositeId] = typeToken.split(':');
    return {
      label: AUDIT_OBJECT_LABELS[compositeType] || startCase(compositeType),
      shortId: compositeId ? shortenIdentifier(compositeId) : null,
    };
  }

  return {
    label: (typeToken && (AUDIT_OBJECT_LABELS[typeToken] || startCase(typeToken))) || 'Không xác định',
    shortId: idToken ? shortenIdentifier(idToken) : null,
  };
};

export const getAuditActorLabel = (log: unknown): string => {
  if (!isRecord(log)) return 'Không xác định';

  const directActor =
    normalizeToken(log.actorName) ??
    normalizeToken(log.actorEmail) ??
    normalizeToken(log.userName) ??
    normalizeToken(log.userEmail) ??
    normalizeToken(log.performedBy);
  if (directActor) return directActor;

  const createdBy = normalizeToken(log.createdBy) ?? normalizeToken(log.actorId) ?? normalizeToken(log.actorUserId);
  if (createdBy) return shortenIdentifier(createdBy);

  const serviceName = normalizeToken(log.serviceName)?.toLowerCase();
  const entityType = normalizeToken(log.entityType)?.toLowerCase();
  if (
    serviceName?.includes('report') ||
    serviceName?.includes('notification') ||
    entityType?.includes('reportjob')
  ) {
    return 'Hệ thống';
  }

  return 'Không xác định';
};

export const isEmptyAuditDetails = (value: unknown): boolean => {
  if (value == null) return true;
  if (!isRecord(value)) return false;
  return Object.keys(value).length === 0;
};

export const formatAuditDetailEntries = (value: unknown, prefix = ''): Array<{ label: string; value: string }> => {
  if (value == null) return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => formatAuditDetailEntries(item, `${prefix}${prefix ? '.' : ''}${index + 1}`));
  }
  if (isRecord(value)) {
    return Object.entries(value).flatMap(([key, nestedValue]) =>
      formatAuditDetailEntries(nestedValue, `${prefix}${prefix ? '.' : ''}${key}`),
    );
  }

  return [{
    label: startCase(prefix || 'value'),
    value: typeof value === 'string' ? value : JSON.stringify(value),
  }];
};
