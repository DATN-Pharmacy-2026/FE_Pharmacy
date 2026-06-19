import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import {
  ActionIconButton,
  AppBadge,
  AppButton,
  AppInput,
  AppPageHeader,
  AppSelect,
  AppTable,
  type AppTableColumn,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import { roleApi, type AdminPermission, type AdminRole } from '@/api/role.api';
import { userApi, type AdminUser } from '@/api/user.api';
import { useToast } from '@stores/toast.store';
import { getFriendlyRoleName, getRoleUserCount } from '@utils/admin-display';
import { getErrorMessage } from '@utils/formatters';

type RoleScope = 'SYSTEM' | 'BRANCH' | 'WAREHOUSE';

type RoleTemplateKey =
  | 'CUSTOM'
  | 'ADMIN'
  | 'STAFF'
  | 'BRANCH_MANAGER'
  | 'PHARMACIST'
  | 'CASHIER'
  | 'INVENTORY_MANAGER'
  | 'CUSTOMER_SERVICE'
  | 'REPORT_VIEWER'
  | 'EMPLOYEE'
  | 'CUSTOMER';

type RoleTemplatePreset = {
  code: string;
  name: string;
  scope: RoleScope;
  description: string;
};

type FeatureDefinition = {
  key: string;
  label: string;
  description: string;
  candidateCodes: string[];
};

type FeatureGroupDefinition = {
  key: string;
  label: string;
  features: FeatureDefinition[];
};

type FeatureRuntime = FeatureDefinition & {
  permissionIds: string[];
  permissionCodes: string[];
  disabled: boolean;
};

type FeatureGroupRuntime = {
  key: string;
  label: string;
  features: FeatureRuntime[];
};

const ROLE_TEMPLATE_PRESETS: Record<Exclude<RoleTemplateKey, 'CUSTOM'>, RoleTemplatePreset> = {
  ADMIN: {
    code: 'ADMIN',
    name: 'Quản trị viên',
    scope: 'SYSTEM',
    description: 'Quản lý các nghiệp vụ và cấu hình hệ thống.',
  },
  STAFF: {
    code: 'STAFF',
    name: 'Nhân viên',
    scope: 'BRANCH',
    description: 'Thực hiện các tác vụ bán hàng POS, tra cứu thuốc và vận hành ca bán hàng tại chi nhánh.',
  },
  BRANCH_MANAGER: {
    code: 'BRANCH_MANAGER',
    name: 'Quản lý chi nhánh',
    scope: 'BRANCH',
    description: 'Quản lý hoạt động bán hàng, nhân viên và tồn kho tại chi nhánh.',
  },
  PHARMACIST: {
    code: 'PHARMACIST',
    name: 'Dược sĩ',
    scope: 'BRANCH',
    description: 'Bán hàng POS, tư vấn thuốc, tra cứu sản phẩm và tồn kho.',
  },
  CASHIER: {
    code: 'CASHIER',
    name: 'Thu ngân',
    scope: 'BRANCH',
    description: 'Thực hiện bán hàng tại quầy, thanh toán và in hóa đơn.',
  },
  INVENTORY_MANAGER: {
    code: 'INVENTORY_MANAGER',
    name: 'Quản lý kho',
    scope: 'WAREHOUSE',
    description: 'Quản lý tồn kho, lô hàng, nhập kho và chuyển kho.',
  },
  CUSTOMER_SERVICE: {
    code: 'CUSTOMER_SERVICE',
    name: 'Chăm sóc khách hàng',
    scope: 'BRANCH',
    description: 'Theo dõi đơn hàng, hỗ trợ khách hàng và xử lý ticket.',
  },
  REPORT_VIEWER: {
    code: 'REPORT_VIEWER',
    name: 'Nhân viên báo cáo',
    scope: 'SYSTEM',
    description: 'Xem báo cáo và thống kê, không thay đổi dữ liệu nghiệp vụ.',
  },
  EMPLOYEE: {
    code: 'EMPLOYEE',
    name: 'Employee',
    scope: 'BRANCH',
    description: 'POS, sales, and branch operations.',
  },
  CUSTOMER: {
    code: 'CUSTOMER',
    name: 'Customer',
    scope: 'SYSTEM',
    description: 'Self-service ordering and profile access.',
  },
};

const FEATURE_GROUPS: FeatureGroupDefinition[] = [
  {
    key: 'pos_staff',
    label: 'Nhóm POS / Nhân viên',
    features: [
      {
        key: 'pos_overview',
        label: 'Tổng quan POS',
        description: 'Vào khu vực POS và xem tổng quan vận hành tại quầy.',
        candidateCodes: ['pos.access'],
      },
      {
        key: 'pos_sales',
        label: 'Bán hàng POS',
        description: 'Tạo hóa đơn POS, thanh toán và xử lý giao dịch bán hàng tại quầy.',
        candidateCodes: ['pos.sell', 'pos_order.create', 'pos_order.view', 'pos_payment.create', 'pos_payment.view'],
      },
      {
        key: 'pos_orders_receipts',
        label: 'Đơn POS / Hóa đơn',
        description: 'Xem đơn POS, giao dịch POS và lịch sử hóa đơn tại quầy.',
        candidateCodes: ['pos_order.view', 'pos_order.update', 'pos_payment.view'],
      },
      {
        key: 'inventory_lookup',
        label: 'Tồn kho / Tra cứu thuốc',
        description: 'Tra cứu sản phẩm, tồn kho và lô thuốc phục vụ bán hàng.',
        candidateCodes: ['inventory.view', 'inventory.lookup', 'product.view', 'product.search', 'batch.view'],
      },
      {
        key: 'shift_management',
        label: 'Ca bán hàng',
        description: 'Xem, mở và đóng ca bán hàng POS.',
        candidateCodes: ['pos.shift.view', 'pos.shift.open', 'pos.shift.close'],
      },
    ],
  },
  {
    key: 'administration',
    label: 'Nhóm Quản trị',
    features: [
      {
        key: 'admin_overview',
        label: 'Tổng quan admin',
        description: 'Truy cập khu vực quản trị và các chức năng điều phối hệ thống.',
        candidateCodes: ['admin.access'],
      },
      {
        key: 'user_management',
        label: 'Người dùng',
        description: 'Xem, tạo, sửa và quản lý vai trò/phạm vi của tài khoản.',
        candidateCodes: ['user.view', 'user.create', 'user.update', 'user.delete', 'user.disable', 'user.assign_role', 'user.assign_scope', 'user.reset_password'],
      },
      {
        key: 'role_management',
        label: 'Vai trò',
        description: 'Quản lý vai trò và phân quyền chi tiết.',
        candidateCodes: ['role.view', 'role.manage', 'permission.manage'],
      },
      {
        key: 'audit_logs',
        label: 'Nhật ký hoạt động',
        description: 'Xem lịch sử thao tác và nhật ký kiểm toán.',
        candidateCodes: ['audit.view'],
      },
      {
        key: 'settings',
        label: 'Cài đặt',
        description: 'Xem và cấu hình các thiết lập hệ thống.',
        candidateCodes: ['settings.view', 'settings.manage', 'admin.access'],
      },
    ],
  },
  {
    key: 'product_catalog',
    label: 'Nhóm Sản phẩm',
    features: [
      {
        key: 'products',
        label: 'Sản phẩm',
        description: 'Xem, tạo, cập nhật và xóa sản phẩm.',
        candidateCodes: ['product.view', 'product.search', 'product.create', 'product.update', 'product.delete'],
      },
      {
        key: 'categories',
        label: 'Danh mục',
        description: 'Quản lý danh mục sản phẩm.',
        candidateCodes: ['category.view', 'category.create', 'category.update', 'category.delete', 'catalog.view', 'catalog.create', 'catalog.update', 'catalog.delete'],
      },
      {
        key: 'brands',
        label: 'Thương hiệu',
        description: 'Quản lý thương hiệu sản phẩm.',
        candidateCodes: ['product.view', 'product.create', 'product.update', 'product.delete'],
      },
    ],
  },
  {
    key: 'sales',
    label: 'Nhóm Bán hàng',
    features: [
      {
        key: 'orders',
        label: 'Đơn hàng',
        description: 'Xem, cập nhật và hủy đơn hàng.',
        candidateCodes: ['order.view', 'order.update', 'order.cancel'],
      },
      {
        key: 'payments',
        label: 'Thanh toán',
        description: 'Xem và xử lý các nghiệp vụ thanh toán.',
        candidateCodes: ['payment.view', 'payment.update', 'payment.manage', 'payment.refund'],
      },
    ],
  },
  {
    key: 'warehouse_operations',
    label: 'Nhóm Kho hàng',
    features: [
      {
        key: 'branches',
        label: 'Chi nhánh',
        description: 'Quản lý danh sách chi nhánh và phạm vi vận hành.',
        candidateCodes: ['branch.view', 'branch.create', 'branch.update', 'branch.delete', 'branch.manage'],
      },
      {
        key: 'warehouses',
        label: 'Kho',
        description: 'Quản lý kho và thông tin kho vận.',
        candidateCodes: ['warehouse.view', 'warehouse.manage', 'warehouse.create', 'warehouse.update'],
      },
      {
        key: 'inventory',
        label: 'Tồn kho',
        description: 'Xem, điều chỉnh, chuyển và tra cứu tồn kho.',
        candidateCodes: ['inventory.view', 'inventory.lookup', 'inventory.update', 'inventory.adjust', 'inventory.transfer'],
      },
      {
        key: 'batches',
        label: 'Lô hàng',
        description: 'Theo dõi và quản lý lô hàng, hạn dùng.',
        candidateCodes: ['batch.view', 'batch.manage', 'batch.create', 'batch.update'],
      },
      {
        key: 'purchase_requests',
        label: 'Phiếu đề xuất mua',
        description: 'Tạo, xem và phê duyệt đề xuất mua hàng.',
        candidateCodes: ['purchase_request.view', 'purchase_request.create', 'purchase_request.approve'],
      },
      {
        key: 'goods_receipts',
        label: 'Phiếu nhập kho',
        description: 'Tạo, cập nhật, nhận và hủy phiếu nhập kho.',
        candidateCodes: ['goods_receipt.view', 'goods_receipt.create', 'goods_receipt.update', 'goods_receipt.receive', 'goods_receipt.cancel'],
      },
      {
        key: 'stock_transfers',
        label: 'Chuyển kho',
        description: 'Xử lý nghiệp vụ chuyển kho giữa các điểm lưu trữ.',
        candidateCodes: ['inventory.view', 'inventory.lookup', 'inventory.update'],
      },
    ],
  },
  {
    key: 'chatbot_notifications',
    label: 'Nhóm Chatbot & thông báo',
    features: [
      {
        key: 'chatbot_tickets',
        label: 'Ticket Chatbot',
        description: 'Theo dõi và xử lý ticket hỗ trợ từ chatbot.',
        candidateCodes: ['admin.access', 'chatbot.internal.read'],
      },
      {
        key: 'notifications',
        label: 'Thông báo',
        description: 'Xem và quản lý thông báo hệ thống.',
        candidateCodes: ['notification.view', 'notification.manage'],
      },
      {
        key: 'notification_preferences',
        label: 'Cấu hình thông báo',
        description: 'Thiết lập kênh nhận và quy tắc thông báo.',
        candidateCodes: ['notification.manage'],
      },
      {
        key: 'notification_templates',
        label: 'Mẫu thông báo',
        description: 'Quản lý mẫu nội dung thông báo.',
        candidateCodes: ['notification.manage'],
      },
    ],
  },
  {
    key: 'reporting',
    label: 'Nhóm Báo cáo',
    features: [
      {
        key: 'reports',
        label: 'Báo cáo',
        description: 'Xem báo cáo và thống kê hệ thống.',
        candidateCodes: ['report.view', 'report.revenue', 'report.shift_revenue'],
      },
      {
        key: 'report_exports',
        label: 'Xuất báo cáo',
        description: 'Xuất file báo cáo từ hệ thống.',
        candidateCodes: ['report.export'],
      },
    ],
  },
];

const STAFF_DEFAULT_FEATURE_KEYS = new Set([
  'pos_overview',
  'pos_sales',
  'pos_orders_receipts',
  'inventory_lookup',
  'shift_management',
]);

const ROLE_TEMPLATE_DEFAULT_FEATURE_KEYS: Partial<Record<RoleTemplateKey, string[] | 'ALL'>> = {
  ADMIN: 'ALL',
  STAFF: Array.from(STAFF_DEFAULT_FEATURE_KEYS),
  PHARMACIST: ['pos_overview', 'pos_sales', 'pos_orders_receipts', 'inventory_lookup', 'shift_management'],
  CASHIER: ['pos_overview', 'pos_sales', 'pos_orders_receipts', 'shift_management'],
  INVENTORY_MANAGER: ['branches', 'warehouses', 'inventory', 'batches', 'purchase_requests', 'goods_receipts', 'stock_transfers'],
  BRANCH_MANAGER: ['pos_overview', 'user_management', 'orders', 'payments', 'branches', 'warehouses', 'inventory', 'batches', 'purchase_requests', 'goods_receipts', 'stock_transfers', 'reports'],
  CUSTOMER_SERVICE: ['orders', 'payments', 'notifications', 'chatbot_tickets'],
  REPORT_VIEWER: ['reports', 'report_exports'],
  EMPLOYEE: ['pos_overview', 'pos_sales', 'pos_orders_receipts', 'inventory_lookup', 'shift_management'],
  CUSTOMER: [],
};

const scopeOptions = (t: (key: string) => string) => [
  { value: 'SYSTEM', label: t('admin:roles.scopes.SYSTEM') },
  { value: 'BRANCH', label: t('admin:roles.scopes.BRANCH') },
  { value: 'WAREHOUSE', label: t('admin:roles.scopes.WAREHOUSE') },
];

const roleTemplateOptions = (): Array<{ value: RoleTemplateKey; label: string }> => [
  { value: 'CUSTOM', label: 'Tùy chỉnh' },
  { value: 'ADMIN', label: 'Quản trị viên' },
  { value: 'EMPLOYEE', label: 'Nhân viên' },
  { value: 'CUSTOMER', label: 'Khách hàng' },
  { value: 'STAFF', label: 'Nhân viên' },
  { value: 'BRANCH_MANAGER', label: 'Quản lý chi nhánh' },
  { value: 'PHARMACIST', label: 'Dược sĩ' },
  { value: 'CASHIER', label: 'Thu ngân' },
  { value: 'INVENTORY_MANAGER', label: 'Quản lý kho' },
  { value: 'CUSTOMER_SERVICE', label: 'Chăm sóc khách hàng' },
  { value: 'REPORT_VIEWER', label: 'Nhân viên báo cáo' },
];

const PERMISSION_GROUP_LABELS: Record<string, string> = {
  chatbot: 'Chatbot',
};

const PERMISSION_LABELS: Record<string, string> = {
  'chatbot.internal.read': 'Tra cứu chatbot nội bộ',
  'pos.dashboard.view': 'Xem tổng quan POS',
  'pos.shift.view': 'Xem ca POS',
  'pos.shift.close': 'Đóng ca POS',
  'pos.shift.open': 'Mở ca POS',
  'pos.access': 'Truy cập khu vực POS',
  'pos.refund': 'Hoàn tiền POS',
  'pos.sell': 'Bán hàng POS',
  'goods_receipt.receive': 'Nhập hàng vào kho',
  'goods_receipt.cancel': 'Hủy phiếu nhập kho',
  'goods_receipt.update': 'Cập nhật phiếu nhập kho',
  'goods_receipt.create': 'Tạo phiếu nhập kho',
  'goods_receipt.view': 'Xem phiếu nhập kho',
  'customer.profile.update_self': 'Khách tự cập nhật hồ sơ',
  'customer.profile.view_self': 'Khách tự xem hồ sơ',
  'customer.order.cancel_self': 'Khách tự hủy đơn',
  'customer.payment.view_self': 'Khách tự xem thanh toán',
  'customer.payment.create': 'Khách tạo thanh toán',
  'customer.create': 'Tạo khách hàng',
  'customer.view': 'Xem khách hàng',
  'customer.order.view_self': 'Khách tự xem đơn hàng',
  'customer.order.create': 'Khách tạo đơn hàng',
  'report.shift_revenue': 'Xem doanh thu theo ca',
  'report.revenue': 'Xem báo cáo doanh thu',
  'report.export': 'Xuất báo cáo',
  'report.view': 'Xem báo cáo',
  'pos_payment.update': 'Cập nhật thanh toán POS',
  'pos_payment.create': 'Tạo thanh toán POS',
  'pos_payment.view': 'Xem thanh toán POS',
  'pos_order.update': 'Cập nhật đơn POS',
  'pos_order.create': 'Tạo đơn POS',
  'pos_order.view': 'Xem đơn POS',
  'inventory.update': 'Cập nhật tồn kho',
  'inventory.lookup': 'Tra cứu tồn kho',
  'inventory.transfer': 'Chuyển kho',
  'inventory.adjust': 'Điều chỉnh tồn kho',
  'inventory.view': 'Xem tồn kho',
  'payment.refund': 'Hoàn tiền',
  'payment.update': 'Cập nhật thanh toán',
  'payment.manage': 'Quản lý thanh toán',
  'payment.view': 'Xem thanh toán',
  'product.delete': 'Xóa sản phẩm',
  'product.update': 'Cập nhật sản phẩm',
  'product.create': 'Tạo sản phẩm',
  'product.search': 'Tìm kiếm sản phẩm',
  'product.view': 'Xem sản phẩm',
  'branch.delete': 'Xóa chi nhánh',
  'branch.update': 'Cập nhật chi nhánh',
  'branch.create': 'Tạo chi nhánh',
  'branch.manage': 'Quản lý chi nhánh',
  'branch.view': 'Xem chi nhánh',
  'user.delete': 'Xóa người dùng',
  'user.reset_password': 'Đặt lại mật khẩu người dùng',
  'user.assign_scope': 'Gán phạm vi truy cập',
  'user.assign_role': 'Gán vai trò',
  'user.disable': 'Vô hiệu hóa người dùng',
  'user.view': 'Xem người dùng',
  'user.update': 'Cập nhật người dùng',
  'user.create': 'Tạo người dùng',
  'permission.manage': 'Quản lý phân quyền',
  'notification.manage': 'Quản lý thông báo',
  'notification.view': 'Xem thông báo',
  'settings.view': 'Xem cài đặt',
  'settings.manage': 'Quản lý cài đặt',
  'audit.view': 'Xem nhật ký hoạt động',
  'purchase_request.approve': 'Duyệt phiếu đề xuất mua',
  'purchase_request.create': 'Tạo phiếu đề xuất mua',
  'purchase_request.view': 'Xem phiếu đề xuất mua',
  'batch.manage': 'Quản lý lô hàng',
  'batch.view': 'Xem lô hàng',
  'order.cancel': 'Hủy đơn hàng',
  'order.update': 'Cập nhật đơn hàng',
  'order.view': 'Xem đơn hàng',
  'catalog.delete': 'Xóa danh mục',
  'catalog.update': 'Cập nhật danh mục',
  'catalog.create': 'Tạo danh mục',
  'catalog.view': 'Xem danh mục',
  'warehouse.manage': 'Quản lý kho',
  'warehouse.view': 'Xem kho',
  'role.view': 'Xem vai trò',
  'role.manage': 'Quản lý vai trò',
  'admin.access': 'Truy cập khu vực quản trị',
};

const formatPermissionGroupLabel = (group: string, t: (key: string, options?: any) => string) => {
  const key = group.toLowerCase();
  const translationKey = `admin:roles.permissionGroups.${key}`;
  const translated = t(translationKey, { defaultValue: '' });
  if (translated && translated !== translationKey && translated !== `roles.permissionGroups.${key}`) {
    return translated;
  }
  return PERMISSION_GROUP_LABELS[key] || key.toUpperCase();
};

const humanizePermissionCode = (code: string): string =>
  code
    .split('.')
    .map((part) =>
      part
        .split('_')
        .map((token) => token.charAt(0).toUpperCase() + token.slice(1).toLowerCase())
        .join(' '),
    )
    .join(' - ');

const formatPermissionLabel = (permission: AdminPermission): string => {
  const code = permission.code?.trim();
  if (!code) return permission.name?.trim() || '-';
  return PERMISSION_LABELS[code] || permission.name?.trim() || humanizePermissionCode(code);
};

const toRoleCode = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');

const uniq = <T,>(values: T[]) => [...new Set(values)];

const RolesPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const { push } = useToast();

  const [rows, setRows] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<AdminRole | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', description: '', scope: 'SYSTEM' as RoleScope, isSystemRole: false });
  const [isCodeTouched, setIsCodeTouched] = useState(false);
  const [roleTemplate, setRoleTemplate] = useState<RoleTemplateKey>('CUSTOM');
  const [formPermissionIds, setFormPermissionIds] = useState<string[]>([]);

  const [permissionRole, setPermissionRole] = useState<AdminRole | null>(null);
  const [assignPermissionIds, setAssignPermissionIds] = useState<string[]>([]);
  const [isAssigning, setIsAssigning] = useState(false);

  const [deleteRole, setDeleteRole] = useState<AdminRole | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [roleRes, permRes, firstUserPage] = await Promise.all([
        roleApi.list(),
        roleApi.listPermissions(),
        userApi.list({ page: 1, limit: 200 }),
      ]);

      let userItems = firstUserPage.items || [];
      if (firstUserPage.meta.totalPages > 1) {
        const nextPages = await Promise.all(
          Array.from({ length: firstUserPage.meta.totalPages - 1 }, (_, index) => userApi.list({ page: index + 2, limit: 200 })),
        );
        userItems = userItems.concat(nextPages.flatMap((currentPage) => currentPage.items || []));
      }

      setRows(roleRes.items || []);
      setPermissions(permRes || []);
      setUsers(userItems);
      setError(null);
    } catch {
      setError(t('admin:roles.loadFailed'));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const permissionByCode = useMemo(() => {
    const map = new Map<string, AdminPermission>();
    permissions.forEach((permission) => {
      if (permission.code) {
        map.set(permission.code, permission);
      }
    });
    return map;
  }, [permissions]);

  const featureGroups = useMemo<FeatureGroupRuntime[]>(() => (
    FEATURE_GROUPS.map((group) => ({
      key: group.key,
      label: group.label,
      features: group.features.map((feature) => {
        const matchedPermissions = uniq(
          feature.candidateCodes
            .map((code) => permissionByCode.get(code))
            .filter((permission): permission is AdminPermission => Boolean(permission)),
        );
        return {
          ...feature,
          permissionIds: matchedPermissions.map((permission) => permission.id),
          permissionCodes: matchedPermissions.map((permission) => permission.code || '').filter(Boolean),
          disabled: matchedPermissions.length === 0,
        };
      }),
    }))
  ), [permissionByCode]);

  const availableFeatureCount = useMemo(
    () => featureGroups.flatMap((group) => group.features).filter((feature) => !feature.disabled).length,
    [featureGroups],
  );

  const selectedFeatureCount = useMemo(
    () =>
      featureGroups
        .flatMap((group) => group.features)
        .filter((feature) => !feature.disabled && feature.permissionIds.every((id) => formPermissionIds.includes(id)))
        .length,
    [featureGroups, formPermissionIds],
  );

  const collectPermissionIdsForFeatures = useCallback((featureKeys: string[]) => {
    const keySet = new Set(featureKeys);
    return uniq(
      featureGroups
        .flatMap((group) => group.features)
        .filter((feature) => keySet.has(feature.key))
        .flatMap((feature) => feature.permissionIds),
    );
  }, [featureGroups]);

  const collectAllPermissionIds = useCallback(
    () => uniq(featureGroups.flatMap((group) => group.features.flatMap((feature) => feature.permissionIds))),
    [featureGroups],
  );

  const openCreate = () => {
    setEditingRole(null);
    setForm({ code: '', name: '', description: '', scope: 'SYSTEM', isSystemRole: false });
    setIsCodeTouched(false);
    setRoleTemplate('CUSTOM');
    setFormPermissionIds([]);
    setIsFormOpen(true);
  };

  const openEdit = (role: AdminRole) => {
    setEditingRole(role);
    setForm({
      code: role.code || '',
      name: role.name || '',
      description: role.description || '',
      scope: (role.scope as RoleScope) || 'SYSTEM',
      isSystemRole: !!(role.isSystemRole ?? role.isSystem),
    });
    setIsCodeTouched(true);
    setRoleTemplate('CUSTOM');
    setFormPermissionIds([]);
    setIsFormOpen(true);
  };

  const applyRoleTemplate = useCallback((template: RoleTemplateKey) => {
    setRoleTemplate(template);
    if (template === 'CUSTOM') {
      setFormPermissionIds([]);
      return;
    }

    const preset = ROLE_TEMPLATE_PRESETS[template];
    setForm((prev) => ({
      ...prev,
      code: preset.code,
      name: preset.name,
      scope: preset.scope,
      description: preset.description,
    }));
    setIsCodeTouched(false);

    const defaultFeatureKeys = ROLE_TEMPLATE_DEFAULT_FEATURE_KEYS[template];
    if (defaultFeatureKeys === 'ALL') {
      setFormPermissionIds(collectAllPermissionIds());
      return;
    }

    if (defaultFeatureKeys?.length) {
      setFormPermissionIds(collectPermissionIdsForFeatures(defaultFeatureKeys));
      return;
    }

    setFormPermissionIds([]);
  }, [collectAllPermissionIds, collectPermissionIdsForFeatures]);

  const toggleFeature = (feature: FeatureRuntime, checked: boolean) => {
    if (feature.disabled) return;
    setFormPermissionIds((prev) => {
      const next = new Set(prev);
      feature.permissionIds.forEach((id) => {
        if (checked) next.add(id);
        else next.delete(id);
      });
      return Array.from(next);
    });
  };

  const toggleGroup = (group: FeatureGroupRuntime, checked: boolean) => {
    const groupPermissionIds = group.features.flatMap((feature) => feature.permissionIds);
    setFormPermissionIds((prev) => {
      const next = new Set(prev);
      groupPermissionIds.forEach((id) => {
        if (checked) next.add(id);
        else next.delete(id);
      });
      return Array.from(next);
    });
  };

  const handleSave = async () => {
    try {
      if (!form.name.trim()) {
        push(t('admin:roles.validation.required'), 'error');
        return;
      }

      setIsSaving(true);
      if (editingRole?.id) {
        await roleApi.update(editingRole.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          scope: form.scope,
          isSystemRole: form.isSystemRole,
        });
      } else {
        const createdRole = await roleApi.create({
          code: form.code.trim() || undefined,
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          scope: form.scope,
          isSystemRole: form.isSystemRole,
        });

        if (formPermissionIds.length > 0) {
          await roleApi.assignPermissions(createdRole.id, formPermissionIds);
        }
      }

      setIsFormOpen(false);
      setFormPermissionIds([]);
      push(t('common:states.success'), 'success');
      await load();
    } catch (e) {
      push(getErrorMessage(e), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const openPermissionPanel = async (role: AdminRole) => {
    try {
      const detail = await roleApi.get(role.id);
      const ids = (detail.rolePermissions || []).map((entry) => entry.permission.id);
      setPermissionRole(detail);
      setAssignPermissionIds(ids);
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const handleAssignPermissions = async () => {
    if (!permissionRole) return;

    try {
      if (assignPermissionIds.length === 0) {
        push(t('admin:roles.validation.permissionsRequired'), 'error');
        return;
      }
      setIsAssigning(true);
      await roleApi.assignPermissions(permissionRole.id, assignPermissionIds);
      push(t('common:states.success'), 'success');
      setPermissionRole(null);
      await load();
    } catch (e) {
      push(getErrorMessage(e), 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteRole) return;

    const derivedUserCount = typeof deleteRole.userCount === 'number'
      ? deleteRole.userCount
      : getRoleUserCount(deleteRole.code, users, deleteRole.name);
    if ((deleteRole.isSystemRole ?? deleteRole.isSystem) || (derivedUserCount ?? 0) > 0) {
      push('Không thể xóa vai trò hệ thống hoặc vai trò đang có người dùng.', 'error');
      setDeleteRole(null);
      return;
    }

    try {
      await roleApi.remove(deleteRole.id);
      push(t('common:states.success'), 'success');
      setDeleteRole(null);
      await load();
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const permissionGroups = useMemo(() => {
    const map = new Map<string, AdminPermission[]>();
    permissions.forEach((item) => {
      const key = item.code?.split('.')[0] || 'other';
      map.set(key, [...(map.get(key) || []), item]);
    });
    return Array.from(map.entries());
  }, [permissions]);

  const columns: AppTableColumn<AdminRole>[] = [
    { header: t('common:labels.code'), cell: (row) => row.code || '-' },
    {
      header: t('common:labels.name'),
      cell: (row) => (
        <div className='space-y-1'>
          <div className='font-medium text-foreground'>{getFriendlyRoleName(row)}</div>
          {row.description ? <div className='text-xs text-muted-foreground'>{row.description}</div> : null}
        </div>
      ),
    },
    { header: t('admin:roles.columns.scope'), cell: (row) => t(`admin:roles.scopes.${row.scope || 'SYSTEM'}`) },
    {
      header: t('admin:roles.columns.systemRole'),
      cell: (row) => (
        <AppBadge className={(row.isSystemRole ?? row.isSystem) ? 'border-slate-200 bg-slate-100 text-slate-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}>
          {(row.isSystemRole ?? row.isSystem) ? t('admin:roles.system') : t('admin:roles.custom')}
        </AppBadge>
      ),
    },
    {
      header: 'Số người dùng',
      cell: (row) => {
        const count = typeof row.userCount === 'number' ? row.userCount : getRoleUserCount(row.code, users, row.name);
        return typeof count === 'number' ? `${count} người dùng` : '-';
      },
    },
    { header: t('common:labels.created'), cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-') },
    {
      id: 'actions',
      header: t('common:labels.actions'),
      className: 'text-right',
      cell: (row) => (
        <div className='flex justify-end gap-2'>
          <ActionIconButton label={t('common:actions.edit')} icon={<Pencil size={16} />} onClick={() => openEdit(row)} />
          <ActionIconButton label={t('admin:roles.actions.assignPermissions')} icon={<ShieldCheck size={16} />} variant='success' onClick={() => void openPermissionPanel(row)} />
          <ActionIconButton
            label={t('common:actions.delete')}
            icon={<Trash2 size={16} />}
            variant='danger'
            disabled={!!(row.isSystemRole ?? row.isSystem) || (typeof row.userCount === 'number' ? row.userCount > 0 : (getRoleUserCount(row.code, users, row.name) ?? 0) > 0)}
            onClick={() => setDeleteRole(row)}
          />
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title={t('admin:roles.title')} message={error} retry={load} />;

  return (
    <div data-testid='roles-page' className='space-y-4'>
      <AppPageHeader title={t('admin:roles.title')} description={t('admin:roles.description')} actions={<AppButton onClick={openCreate}>{t('admin:roles.actions.create')}</AppButton>} />

      {isFormOpen ? (
        <div className='space-y-4 rounded-xl border border-border bg-card p-4'>
          <h3 className='text-lg font-semibold text-foreground'>{editingRole ? t('admin:roles.actions.edit') : t('admin:roles.actions.create')}</h3>

          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            {!editingRole ? (
              <AppSelect
                label='Mẫu vai trò'
                options={roleTemplateOptions()}
                value={roleTemplate}
                onValueChange={(value) => applyRoleTemplate(value as RoleTemplateKey)}
              />
            ) : null}
            <AppInput
              label={t('common:labels.code')}
              value={form.code}
              onChange={(e) => {
                setIsCodeTouched(true);
                setForm((prev) => ({ ...prev, code: toRoleCode(e.target.value) }));
              }}
              disabled={!!editingRole}
              placeholder={t('admin:roles.fields.autoCodePlaceholder')}
            />
            <AppInput
              label={t('common:labels.name')}
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name: nextName,
                  code: !editingRole && !isCodeTouched ? toRoleCode(nextName) : prev.code,
                }));
              }}
              required
            />
            <div className='space-y-1'>
              <AppSelect label={t('admin:roles.columns.scope')} options={scopeOptions(t)} value={form.scope} onValueChange={(value) => setForm((prev) => ({ ...prev, scope: value as RoleScope }))} />
              <p className='text-xs text-muted-foreground'>
                Phạm vi cho biết vai trò áp dụng ở cấp hệ thống, chi nhánh hoặc kho; không phải tên chức danh.
              </p>
            </div>
            <AppInput label={t('admin:roles.fields.description')} value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} />
          </div>

          <label className='inline-flex items-center gap-2 text-sm text-foreground'>
            <input type='checkbox' checked={form.isSystemRole} onChange={(e) => setForm((prev) => ({ ...prev, isSystemRole: e.target.checked }))} />
            <span>{t('admin:roles.fields.isSystemRole')}</span>
          </label>

          {!editingRole ? (
            <div className='space-y-4 rounded-xl border border-border bg-muted/20 p-4'>
              <div className='flex flex-col gap-1'>
                <h4 className='text-base font-semibold text-foreground'>Quyền truy cập chức năng</h4>
                <p className='text-sm text-muted-foreground'>
                  Chọn theo chức năng nghiệp vụ; hệ thống sẽ tự map sang permission key gốc khi lưu role.
                </p>
                <p className='text-sm font-medium text-foreground'>Đã chọn {selectedFeatureCount}/{availableFeatureCount} chức năng</p>
              </div>

              <div className='space-y-4'>
                {featureGroups.map((group) => {
                  const selectableFeatures = group.features.filter((feature) => !feature.disabled);
                  const selectedCount = selectableFeatures.filter((feature) => feature.permissionIds.every((id) => formPermissionIds.includes(id))).length;
                  const groupChecked = selectableFeatures.length > 0 && selectedCount === selectableFeatures.length;

                  return (
                    <div key={group.key} className='space-y-3 rounded-lg border border-border bg-card p-4'>
                      <div className='flex items-center justify-between gap-3'>
                        <div>
                          <p className='font-semibold text-foreground'>{group.label}</p>
                          <p className='text-xs text-muted-foreground'>Đã chọn {selectedCount}/{selectableFeatures.length} chức năng trong nhóm này.</p>
                        </div>
                        <label className='inline-flex items-center gap-2 text-sm text-foreground'>
                          <input
                            type='checkbox'
                            checked={groupChecked}
                            disabled={selectableFeatures.length === 0}
                            onChange={(e) => toggleGroup(group, e.target.checked)}
                          />
                          <span>Chọn tất cả nhóm</span>
                        </label>
                      </div>

                      <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
                        {group.features.map((feature) => {
                          const checked = !feature.disabled && feature.permissionIds.every((id) => formPermissionIds.includes(id));
                          return (
                            <label
                              key={feature.key}
                              className={`flex items-start gap-3 rounded-lg border p-3 ${
                                feature.disabled ? 'border-dashed border-border bg-muted/30 opacity-60' : 'border-border bg-background'
                              }`}
                            >
                              <input
                                type='checkbox'
                                checked={checked}
                                disabled={feature.disabled}
                                onChange={(e) => toggleFeature(feature, e.target.checked)}
                              />
                              <div className='space-y-1'>
                                <div className='font-medium text-foreground'>{feature.label}</div>
                                <p className='text-xs text-muted-foreground'>{feature.description}</p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <p className='text-sm text-muted-foreground'>
            Sau khi tạo vai trò, hãy gán vai trò này cho tài khoản tại trang Người dùng.
          </p>

          <div className='flex justify-end gap-2'>
            <AppButton variant='outline' onClick={() => setIsFormOpen(false)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={isSaving} onClick={() => void handleSave()}>{t('common:actions.save')}</AppButton>
          </div>
        </div>
      ) : null}

      {permissionRole ? (
        <div className='rounded-xl border border-border bg-card p-4 space-y-3'>
          <h3 className='text-lg font-semibold text-foreground'>
            {t('admin:roles.actions.assignPermissions')} - {getFriendlyRoleName(permissionRole)}
          </h3>
          <div className='max-h-80 overflow-auto rounded-lg border border-border p-3 space-y-3'>
            {permissionGroups.map(([group, items]) => (
              <div key={group} className='space-y-2'>
                <p className='text-xs uppercase tracking-wide text-muted-foreground'>{formatPermissionGroupLabel(group, t)}</p>
                <div className='grid grid-cols-1 gap-2 md:grid-cols-2'>
                  {items.map((permission) => {
                    const checked = assignPermissionIds.includes(permission.id);
                    return (
                      <label key={permission.id} className='inline-flex items-center gap-2 text-sm text-foreground'>
                        <input
                          type='checkbox'
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...assignPermissionIds, permission.id]
                              : assignPermissionIds.filter((id) => id !== permission.id);
                            setAssignPermissionIds(next);
                          }}
                        />
                        <span>{formatPermissionLabel(permission)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className='flex justify-end gap-2'>
            <AppButton variant='outline' onClick={() => setPermissionRole(null)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={isAssigning} onClick={() => void handleAssignPermissions()}>{t('common:actions.save')}</AppButton>
          </div>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState title={t('admin:roles.empty')} />
      ) : (
        <div className='glass-card overflow-x-auto rounded-2xl'>
          <AppTable<AdminRole> tableTestId='roles-table' columns={columns} data={rows} rowKey={(row) => row.id} />
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteRole}
        onClose={() => setDeleteRole(null)}
        onConfirm={async () => void handleDelete()}
        title={t('admin:roles.deleteTitle')}
        description={t('admin:roles.deleteConfirm')}
        cancelText={t('common:actions.cancel')}
        confirmText={t('common:actions.confirm')}
      />
    </div>
  );
};

export default RolesPage;
