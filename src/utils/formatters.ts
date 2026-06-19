export const formatCurrencyVnd = (value: number | null | undefined) =>
  `${Number(value || 0).toLocaleString('vi-VN')} đ`;

export const formatNumberVnd = (value: number | null | undefined) =>
  Number(value || 0).toLocaleString('vi-VN');

export const formatVndInput = (value: number | null | undefined) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? ''
    : Number(value).toLocaleString('vi-VN');

export const parseVndInput = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
};

export const formatDateTime = (value?: string | Date | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
};

export const formatDate = (value?: string | Date | null) =>
  value ? new Date(value).toLocaleDateString('vi-VN') : '-';

export const formatQuantity = (value: number | string | null | undefined) =>
  Number(value || 0).toLocaleString('vi-VN');

export const formatPercent = (value: number | null | undefined) =>
  `${Number(value || 0).toLocaleString('vi-VN')}%`;

export const maskSensitiveValue = (key: string, value: unknown) =>
  /secret|token|password|smtp|database|jwt|cookie|authorization/i.test(key)
    ? '******'
    : value;

export const getErrorMessage = (error: any) => {
  const status = error?.response?.status;
  const serverMessage = error?.response?.data?.message;
  const normalizedServerMessage = Array.isArray(serverMessage)
    ? serverMessage.filter(Boolean).join(', ')
    : typeof serverMessage === 'string'
      ? serverMessage
      : '';

  if (status === 400 && normalizedServerMessage) return normalizedServerMessage;
  if (status === 400) return 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.';
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (status === 404) return 'Không tìm thấy dữ liệu.';
  if (status === 409 && normalizedServerMessage) return normalizedServerMessage;
  if (status === 409) return 'Dữ liệu bị trùng hoặc đã thay đổi. Vui lòng thử lại.';
  if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
  if (status >= 500) return 'Có lỗi xảy ra từ hệ thống. Vui lòng thử lại.';
  return normalizedServerMessage || error?.message || 'Thao tác thất bại. Vui lòng thử lại.';
};
