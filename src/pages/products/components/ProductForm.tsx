import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { catalogService } from '@services/catalog/catalog.service';
import {
  getProductImageUrl,
  normalizeCatalogImageUrl,
  toRelativeUploadUrl,
} from '@services/catalog/catalog.utils';
import {
  Category,
  Brand,
  Product,
  CreateProductPayload,
  ProductStatus,
} from '@services/catalog/catalog.types';
import { DOSAGE_FORMS, UNITS } from '@constants/product';
import { ImagePlus, Save, Info, Pill } from 'lucide-react';
import { AppButton } from '@components/common';
import { branchApi, supplierApi, warehouseApi } from '@services/operation/operation.api';
import type { Branch, Supplier, Warehouse } from '@services/operation/operation.types';
import { formatVndInput, parseVndInput } from '@utils/formatters';
import { useBranchContext } from '@hooks/useBranchContext';

export interface ProductFormValues extends CreateProductPayload {
  imageUrl?: string;
  imageAlt?: string;
  imageFile?: File;
  createInitialStock?: boolean;
  branchId?: string;
  warehouseId?: string;
  supplierId?: string;
  batchNo?: string;
  manufactureDate?: string;
  expiryDate?: string;
  initialQuantity?: number;
  minStockLevel?: number;
  unitCost?: number;
}

type ProductFormErrorField =
  | 'name'
  | 'slug'
  | 'status'
  | 'categoryId'
  | 'sku'
  | 'barcode'
  | 'imageUrl'
  | 'basePrice'
  | 'unit'
  | 'branchId'
  | 'warehouseId'
  | 'supplierId'
  | 'batchNo'
  | 'initialQuantity'
  | 'minStockLevel'
  | 'manufactureDate'
  | 'expiryDate'
  | 'unitCost';

type ProductFormErrors = Partial<Record<ProductFormErrorField, string>> & {
  form?: string;
};

interface ProductFormProps {
  initialData?: Product;
  onSubmit: (data: ProductFormValues) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    {typeof children === 'string' ? children.replace(/\s*\*+\s*$/, '') : children}
    <span className="ml-1 text-red-600" aria-hidden="true">*</span>
  </>
);

const FieldError: React.FC<{ message?: string }> = ({ message }) =>
  message ? <p className="mt-2 text-sm font-medium text-red-600">{message}</p> : null;

const parseDateOnly = (value?: string) => {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const differenceInDays = (from: Date, to: Date) =>
  Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));

const formatDateCode = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

const normalizeCodeToken = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeBarcodeToken = (value: string) => value.replace(/\D+/g, '').slice(0, 13);

const buildSequenceCode = (length: number) =>
  String(Math.floor(Math.random() * 10 ** length)).padStart(length, '0');

const isValidHttpUrl = (value: string) => {
  const trimmedValue = value.trim();
  if (!trimmedValue) return true;
  if (trimmedValue.startsWith('/')) return true;
  if (trimmedValue.startsWith('api/uploads/') || trimmedValue.startsWith('uploads/')) return true;
  try {
    const parsed = new URL(trimmedValue);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

const ProductForm: React.FC<ProductFormProps> = ({ initialData, onSubmit, onCancel, isLoading }) => {
  const { t } = useTranslation('catalog');
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [localImagePreview, setLocalImagePreview] = useState('');
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);

  const [formData, setFormData] = useState<ProductFormValues>({
    categoryId: initialData?.categoryId || '',
    brandId: initialData?.brandId || '',
    sku: initialData?.sku || '',
    barcode: initialData?.barcode || '',
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    activeIngredient: initialData?.activeIngredient || '',
    dosageForm: initialData?.dosageForm || 'Tablet',
    strength: initialData?.strength || '',
    registrationNumber: initialData?.registrationNumber || '',
    requiresPrescription: initialData?.requiresPrescription || false,
    unit: initialData?.unit || 'Box',
    basePrice: initialData?.basePrice || 0,
    minStockLevel: initialData ? Number(initialData.minStockLevel || 0) : undefined,
    status: (initialData?.status as ProductStatus) || 'ACTIVE',
    imageUrl:
      toRelativeUploadUrl(getProductImageUrl(initialData)) ||
      getProductImageUrl(initialData) ||
      '',
    imageAlt: initialData?.images?.[0]?.alt || initialData?.name || '',
    imageFile: undefined,
    createInitialStock: !initialData,
    branchId: '',
    warehouseId: '',
    supplierId: '',
    batchNo: '',
    manufactureDate: '',
    expiryDate: '',
    initialQuantity: undefined,
    unitCost: Number(initialData?.basePrice || 0),
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, brs, branchRes, warehouseRes, supplierRes] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getBrands(),
          branchApi.list({ page: 1, limit: 100 }),
          warehouseApi.list({ page: 1, limit: 100 }),
          supplierApi.list({ page: 1, limit: 100, status: 'ACTIVE' }),
        ]);
        setCategories(cats);
        setBrands(brs);
        setBranches(branchRes.items);
        setWarehouses(warehouseRes.items);
        setSuppliers(supplierRes.items);
        if (!initialData) {
          const preferredBranch =
            branchRes.items.find((branch) => branch.id === selectedBranchId) ??
            branchRes.items[0];
          const preferredWarehouse =
            warehouseRes.items.find(
              (warehouse) =>
                warehouse.id === selectedWarehouseId &&
                warehouse.branchId === preferredBranch?.id,
            ) ??
            warehouseRes.items.find(
              (warehouse) => warehouse.branchId === preferredBranch?.id,
            );
          setFormData((previous) => ({
            ...previous,
            branchId: preferredBranch?.id || '',
            warehouseId: preferredWarehouse?.id || '',
          }));
        }
      } catch (error) {
        console.error('Failed to fetch form data', error);
      }
    };
    fetchData();
  }, [initialData, selectedBranchId, selectedWarehouseId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    let nextValue = type === 'number' ? Number(val) : val;
    if (typeof nextValue === 'string') {
      if (name === 'sku' || name === 'batchNo') nextValue = normalizeCodeToken(nextValue);
      if (name === 'barcode') nextValue = normalizeBarcodeToken(nextValue);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));
    setErrors((previous) => {
      if (!previous[name as ProductFormErrorField] && !previous.form) return previous;
      return {
        ...previous,
        [name]: undefined,
        form: undefined,
      };
    });
  };

  const generateSlug = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const slug = generateSlug(name);
    setFormData((prev) => ({
      ...prev,
      name,
      slug,
    }));
    setErrors((previous) => ({
      ...previous,
      name: undefined,
      slug: undefined,
      form: undefined,
    }));
  };

  const handleMoneyChange = (name: 'basePrice' | 'unitCost', value: string) => {
    setFormData((previous) => ({
      ...previous,
      [name]: parseVndInput(value),
    }));
    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
      form: undefined,
    }));
  };

  const handleImageFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      window.alert('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      window.alert('Ảnh phải nhỏ hơn 5 MB.');
      event.target.value = '';
      return;
    }

    setImagePreviewError(false);
    
    try {
      // Hiển thị ảnh preview ngay lập tức
      const reader = new FileReader();
      reader.onload = () => setLocalImagePreview(String(reader.result || ''));
      reader.readAsDataURL(file);
      
      // Đồng thời upload lên server để lấy URL thật
      const uploadedUrl = await catalogService.uploadProductImage(file);
      
      setFormData((previous) => ({
        ...previous,
        imageUrl: uploadedUrl,
        imageFile: undefined, // Đã upload xong nên không cần gửi lại file khi submit form
        imageAlt: previous.imageAlt || previous.name,
      }));
      setErrors((previous) => ({
        ...previous,
        imageUrl: undefined,
        form: undefined,
      }));
    } catch (error) {
      console.error('Lỗi upload ảnh:', error);
      window.alert('Đã có lỗi xảy ra khi tải ảnh lên. Vui lòng thử lại.');
      setImagePreviewError(true);
    }
  };

  const handleImageUrlChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextUrl = event.target.value;
    setFormData((previous) => ({
      ...previous,
      imageUrl: nextUrl,
    }));
    setImagePreviewError(false);
    setErrors((previous) => ({
      ...previous,
      imageUrl: undefined,
      form: undefined,
    }));
  };

  const handleImageUrlBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const nextUrl = event.target.value.trim();
    if (!nextUrl) return;
    if (!isValidHttpUrl(nextUrl)) {
      setErrors((previous) => ({
        ...previous,
        imageUrl: 'URL ảnh không hợp lệ. Vui lòng nhập URL http hoặc https.',
      }));
      return;
    }

    const normalizedInput = toRelativeUploadUrl(nextUrl) || nextUrl;
    if (normalizedInput !== formData.imageUrl) {
      setFormData((previous) => ({
        ...previous,
        imageUrl: normalizedInput,
      }));
    }
  };

  const handleRemoveImage = () => {
    setLocalImagePreview('');
    setImagePreviewError(false);
    setFormData((previous) => ({
      ...previous,
      imageFile: undefined,
      imageUrl: '',
      imageAlt: previous.name,
    }));
    setErrors((previous) => ({
      ...previous,
      imageUrl: undefined,
      form: undefined,
    }));
    if (imageFileInputRef.current) {
      imageFileInputRef.current.value = '';
    }
  };

  const handleChangeImage = () => {
    imageFileInputRef.current?.click();
  };

  const selectedCategory = categories.find((category) => category.id === formData.categoryId);
  const isMedicineCategory = !!selectedCategory &&
    /medicine|thuoc|duoc|dược|pharma|drug/i.test(`${selectedCategory.slug} ${selectedCategory.name}`);
  const codePrefix = isMedicineCategory ? 'MED' : 'PRD';
  const missingMedicineFields = [
    !formData.activeIngredient?.trim() ? 'Hoạt chất' : null,
    !formData.dosageForm?.trim() ? 'Dạng bào chế' : null,
    !formData.strength?.trim() ? 'Hàm lượng' : null,
    !formData.registrationNumber?.trim() ? 'Số đăng ký' : null,
  ].filter(Boolean) as string[];
  const manufactureDateValue = parseDateOnly(formData.manufactureDate);
  const expiryDateValue = parseDateOnly(formData.expiryDate);
  const today = parseDateOnly(new Date().toISOString().slice(0, 10));
  const daysUntilExpiry =
    expiryDateValue && today ? differenceInDays(today, expiryDateValue) : null;
  const shelfLifeDays =
    manufactureDateValue && expiryDateValue
      ? differenceInDays(manufactureDateValue, expiryDateValue)
      : null;
  const showExpiringSoonWarning =
    !initialData &&
    !!formData.createInitialStock &&
    daysUntilExpiry !== null &&
    daysUntilExpiry > 0 &&
    daysUntilExpiry < 30;
  const showShelfLifeWarning =
    !initialData &&
    !!formData.createInitialStock &&
    shelfLifeDays !== null &&
    shelfLifeDays > 0 &&
    shelfLifeDays < 30;
  const showMinStockWarning =
    !initialData &&
    !!formData.createInitialStock &&
    typeof formData.initialQuantity === 'number' &&
    typeof formData.minStockLevel === 'number' &&
    formData.initialQuantity > 0 &&
    formData.minStockLevel > formData.initialQuantity;
  const showPriceBelowCostWarning =
    Number(formData.basePrice || 0) > 0 &&
    Number(formData.unitCost || 0) > 0 &&
    Number(formData.basePrice || 0) < Number(formData.unitCost || 0);
  const hasBasicRequiredFields =
    !!formData.name.trim() &&
    !!formData.slug.trim() &&
    !!formData.categoryId &&
    !!formData.sku.trim() &&
    Number(formData.basePrice || 0) > 0 &&
    !!formData.unit?.trim();
  const hasInitialStockRequiredFields =
    !formData.createInitialStock ||
    initialData ||
    (!!formData.branchId &&
      !!formData.warehouseId &&
      !!formData.batchNo?.trim() &&
      Number(formData.initialQuantity || 0) > 0 &&
      !!formData.manufactureDate &&
      !!formData.expiryDate &&
      Number(formData.unitCost ?? 0) >= 0);
  const isSubmitDisabled = isLoading || !hasBasicRequiredFields || !hasInitialStockRequiredFields;

  const handleGenerateSku = () => {
    setFormData((previous) => ({
      ...previous,
      sku: `${codePrefix}-${formatDateCode()}-${buildSequenceCode(3)}`,
    }));
    setErrors((previous) => ({ ...previous, sku: undefined, form: undefined }));
  };

  const handleGenerateBatchNo = () => {
    setFormData((previous) => ({
      ...previous,
      batchNo: `LOT-${formatDateCode()}-${buildSequenceCode(3)}`,
    }));
    setErrors((previous) => ({ ...previous, batchNo: undefined, form: undefined }));
  };

  const handleGenerateBarcode = () => {
    const dateCode = formatDateCode().slice(2);
    setFormData((previous) => ({
      ...previous,
      barcode: normalizeBarcodeToken(`893${dateCode}${buildSequenceCode(4)}`),
    }));
    setErrors((previous) => ({ ...previous, barcode: undefined, form: undefined }));
  };

  const validateBusinessRules = async () => {
    const nextErrors: ProductFormErrors = {};
    const trimmedName = formData.name.trim();
    const trimmedSlug = formData.slug.trim();
    const trimmedSku = formData.sku.trim();
    const trimmedBarcode = formData.barcode?.trim();
    const trimmedImageUrl = formData.imageUrl?.trim();

    if (!trimmedName) nextErrors.name = 'Tên sản phẩm không được để trống.';
    if (!trimmedSlug) nextErrors.slug = 'Slug không được để trống.';
    if (!initialData && formData.status === 'ACTIVE' && !formData.createInitialStock) {
      nextErrors.status = 'Sản phẩm đang bán phải có tồn kho ban đầu.';
    }
    if (!formData.categoryId) nextErrors.categoryId = 'Danh mục là bắt buộc.';
    if (!trimmedSku) nextErrors.sku = 'SKU không được để trống.';
    if (Number(formData.basePrice || 0) <= 0) nextErrors.basePrice = 'Giá bán phải lớn hơn 0.';
    if (!formData.unit?.trim()) nextErrors.unit = 'Đơn vị cơ bản là bắt buộc.';
    if (trimmedImageUrl && !isValidHttpUrl(trimmedImageUrl)) {
      nextErrors.imageUrl = 'URL ảnh không hợp lệ. Vui lòng nhập URL http hoặc https.';
    }

    if (!initialData && formData.createInitialStock) {
      if (!formData.branchId) nextErrors.branchId = 'Chi nhánh là bắt buộc.';
      if (!formData.warehouseId) nextErrors.warehouseId = 'Kho nhập là bắt buộc.';
      if (!formData.batchNo?.trim()) nextErrors.batchNo = 'Mã lô là bắt buộc.';
      if (Number(formData.initialQuantity || 0) <= 0) nextErrors.initialQuantity = 'Số lượng nhập phải lớn hơn 0.';
      if (Number(formData.minStockLevel ?? 0) < 0) nextErrors.minStockLevel = 'Tồn kho tối thiểu không được nhỏ hơn 0.';
      if (!formData.manufactureDate) nextErrors.manufactureDate = 'Ngày sản xuất là bắt buộc.';
      if (!formData.expiryDate) nextErrors.expiryDate = 'Hạn sử dụng là bắt buộc.';
      if (Number(formData.unitCost ?? 0) < 0) nextErrors.unitCost = 'Giá vốn không được nhỏ hơn 0.';
    }

    if (
      formData.createInitialStock &&
      manufactureDateValue &&
      expiryDateValue &&
      manufactureDateValue >= expiryDateValue
    ) {
      nextErrors.expiryDate = 'Hạn sử dụng phải sau ngày sản xuất.';
    }

    if (
      formData.createInitialStock &&
      expiryDateValue &&
      today &&
      expiryDateValue <= today
    ) {
      nextErrors.expiryDate = 'Hạn sử dụng phải lớn hơn ngày hiện tại.';
    }

    if (Object.keys(nextErrors).length > 0) return nextErrors;

    const duplicateChecks: Array<Promise<void>> = [];

    duplicateChecks.push(
      catalogService
        .getProductBySlug(trimmedSlug)
        .then((product) => {
          if (!initialData || product.id !== initialData.id) {
            nextErrors.slug = 'Slug đã tồn tại.';
          }
        })
        .catch(() => undefined),
    );

    duplicateChecks.push(
      catalogService
        .getProductBySku(trimmedSku)
        .then((product) => {
          if (!initialData || product.id !== initialData.id) {
            nextErrors.sku = 'SKU đã tồn tại.';
          }
        })
        .catch(() => undefined),
    );

    if (trimmedBarcode) {
      duplicateChecks.push(
        catalogService
          .getProductByBarcode(trimmedBarcode)
          .then((product) => {
            if (!initialData || product.id !== initialData.id) {
              nextErrors.barcode = 'Mã vạch đã tồn tại.';
            }
          })
          .catch(() => undefined),
      );
    }

    await Promise.all(duplicateChecks);
    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = await validateBusinessRules();
    if (Object.keys(validationErrors).length > 0) {
      setErrors({
        ...validationErrors,
        form: 'Vui lòng kiểm tra lại các trường đang báo lỗi.',
      });
      const focusOrder: ProductFormErrorField[] = [
        'name',
        'slug',
        'status',
        'categoryId',
        'sku',
        'barcode',
        'basePrice',
        'unit',
        'branchId',
        'warehouseId',
        'supplierId',
        'batchNo',
        'initialQuantity',
        'minStockLevel',
        'manufactureDate',
        'expiryDate',
        'unitCost',
        'imageUrl',
      ];
      const firstErrorField = focusOrder.find((field) => validationErrors[field]);
      if (firstErrorField) {
        window.requestAnimationFrame(() => {
          const element = document.querySelector(`[name="${firstErrorField}"]`) as HTMLElement | null;
          element?.focus();
        });
      }
      return;
    }
    setErrors({});
    await onSubmit({
      ...formData,
      imageUrl:
        toRelativeUploadUrl(formData.imageUrl?.trim()) ||
        formData.imageUrl?.trim() ||
        '',
    });
  };

  const availableWarehouses = formData.branchId
    ? warehouses.filter((warehouse) => warehouse.branchId === formData.branchId)
    : warehouses;

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in duration-500">
      {errors.form && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errors.form}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <Info size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              {t('products.form.sections.general')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.name')}</RequiredLabel></label>
                <input type="text" name="name" value={formData.name} onChange={handleNameChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.name')} />
                <FieldError message={errors.name} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.slug')}</RequiredLabel></label>
                <input type="text" name="slug" value={formData.slug} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/60 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-xs text-foreground" placeholder={t('products.form.placeholders.slug')} />
                <FieldError message={errors.slug} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.fields.status')}</RequiredLabel></label>
                <select name="status" value={formData.status} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  {(['ACTIVE', 'INACTIVE', 'DRAFT', 'DISCONTINUED'] as ProductStatus[]).map((value) => (
                    <option key={value} value={value} className="bg-card text-foreground">
                      {t(`products.status.${value}`)}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.status} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.form.labels.description')}</label>
                <textarea name="description" value={formData.description} onChange={handleChange} rows={4} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.description')}></textarea>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">{t('products.form.sections.pricing')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.basePrice')}</RequiredLabel></label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    name="basePrice"
                    value={formatVndInput(formData.basePrice)}
                    onChange={(event) => handleMoneyChange('basePrice', event.target.value)}
                    required
                    placeholder="Nhập giá bán"
                    className="w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 pr-16 text-right text-lg font-bold text-blue-600 outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring dark:text-blue-400"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-muted-foreground">VND</span>
                </div>
                <FieldError message={errors.basePrice} />
                {showPriceBelowCostWarning && (
                  <p className="mt-2 text-sm font-medium text-amber-700">
                    Giá bán đang thấp hơn giá vốn. Hãy kiểm tra lại biên lợi nhuận.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.form.labels.baseUnit')}</RequiredLabel></label>
                <select name="unit" value={formData.unit} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  {UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value} className="bg-card text-foreground">
                      {unit.label}
                    </option>
                    ))}
                </select>
                <p className="mt-2 text-xs text-muted-foreground">
                  Quy ước tham khảo: 1 hộp = 10 vỉ, 1 vỉ = 10 viên.
                </p>
                <FieldError message={errors.unit} />
              </div>
            </div>
          </div>

          {!initialData && (
            <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
              <h3 className="text-lg font-bold text-foreground mb-6">Tồn kho ban đầu</h3>
              <label className="mb-4 flex items-center gap-3 text-sm font-semibold text-foreground">
                <input
                  type="checkbox"
                  name="createInitialStock"
                  checked={!!formData.createInitialStock}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setFormData((previous) => ({
                      ...previous,
                      createInitialStock: checked,
                      status:
                        !checked && previous.status === 'ACTIVE'
                          ? 'DRAFT'
                          : previous.status,
                    }));
                    if (!checked) {
                      setErrors((previous) => ({
                        ...previous,
                        branchId: undefined,
                        warehouseId: undefined,
                        supplierId: undefined,
                        batchNo: undefined,
                        initialQuantity: undefined,
                        minStockLevel: undefined,
                        manufactureDate: undefined,
                        expiryDate: undefined,
                        unitCost: undefined,
                        form: undefined,
                      }));
                    }
                  }}
                  className="h-4 w-4 rounded border-border bg-muted/40 text-primary focus:ring-primary"
                />
                <span>[✓] Nhập tồn kho ban đầu</span>
              </label>
              {formData.createInitialStock ? (
                <>
                  <p className="mb-4 text-sm text-muted-foreground">
                    Nhập tồn kho/lô hàng ngay khi tạo sản phẩm để hệ thống sẵn sàng theo dõi số lượng và hạn dùng.
                  </p>
                  {showExpiringSoonWarning && (
                <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Lô thuốc sắp hết hạn, vui lòng kiểm tra lại.
                </div>
              )}
                  {showShelfLifeWarning && (
                <div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
                  Hạn sử dụng quá gần ngày sản xuất.
                </div>
              )}
                  {showMinStockWarning && (
                <div className="mb-4 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                  Tồn kho tối thiểu đang lớn hơn số lượng nhập ban đầu, vui lòng kiểm tra lại.
                </div>
              )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Chi nhánh</RequiredLabel></label>
                    <select
                      name="branchId"
                      value={formData.branchId || ''}
                      onChange={(event) => {
                        const branchId = event.target.value;
                        const firstWarehouse = warehouses.find((warehouse) => warehouse.branchId === branchId);
                        setFormData((previous) => ({
                          ...previous,
                          branchId,
                          warehouseId: firstWarehouse?.id || '',
                        }));
                        setErrors((previous) => ({
                          ...previous,
                          branchId: undefined,
                          warehouseId: undefined,
                          form: undefined,
                        }));
                      }}
                      required
                      className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl"
                    >
                      <option value="">Chọn chi nhánh</option>
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                      ))}
                    </select>
                    <FieldError message={errors.branchId} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Kho nhập</RequiredLabel></label>
                    <select name="warehouseId" value={formData.warehouseId || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl">
                      <option value="">Chọn kho</option>
                      {availableWarehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
                      ))}
                    </select>
                    <FieldError message={errors.warehouseId} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Nhà cung cấp</label>
                    <select name="supplierId" value={formData.supplierId || ''} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl">
                      <option value="">Chưa chọn nhà cung cấp</option>
                      {suppliers.map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                      ))}
                    </select>
                    <FieldError message={errors.supplierId} />
                  </div>
                                    <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <label className="block text-sm font-bold text-muted-foreground"><RequiredLabel>Mã lô</RequiredLabel></label>
                      <button type="button" onClick={handleGenerateBatchNo} className="text-xs font-semibold text-primary hover:underline">Gợi ý LOT</button>
                    </div>
                    <input name="batchNo" value={formData.batchNo || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl font-mono uppercase" placeholder="LOT-20260609-001" />
                    <p className="mt-2 text-xs text-muted-foreground">Mẫu gợi ý: LOT-YYYYMMDD-001</p>
                    <FieldError message={errors.batchNo} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Số lượng nhập</RequiredLabel></label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      name="initialQuantity"
                      value={formData.initialQuantity ?? ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        setFormData((previous) => ({
                          ...previous,
                          initialQuantity: value === '' ? undefined : Number(value),
                        }));
                      }}
                      required
                      className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl"
                      />
                      <FieldError message={errors.initialQuantity} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Tồn kho tối thiểu</label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      name="minStockLevel"
                      value={formData.minStockLevel ?? ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        setFormData((previous) => ({
                          ...previous,
                          minStockLevel: value === '' ? undefined : Number(value),
                        }));
                        setErrors((previous) => ({
                          ...previous,
                          minStockLevel: undefined,
                          form: undefined,
                        }));
                      }}
                      className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl"
                    />
                    <FieldError message={errors.minStockLevel} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Ngày sản xuất</RequiredLabel></label>
                    <input type="date" name="manufactureDate" value={formData.manufactureDate || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl" />
                    <FieldError message={errors.manufactureDate} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Hạn sử dụng</RequiredLabel></label>
                    <input type="date" name="expiryDate" value={formData.expiryDate || ''} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl" />
                    <FieldError message={errors.expiryDate} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>Giá vốn</RequiredLabel></label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                      name="unitCost"
                      value={formatVndInput(formData.unitCost)}
                      onChange={(event) => handleMoneyChange('unitCost', event.target.value)}
                      required
                      placeholder="Nhập giá vốn"
                      className="w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 pr-16 text-right font-semibold"
                     />
                       <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-muted-foreground">VND</span>
                     </div>
                     <FieldError message={errors.unitCost} />
                   </div>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-4 text-sm text-muted-foreground">
                  Chỉ tạo thông tin sản phẩm, chưa tạo tồn kho hoặc lô hàng. Khi hàng về, bạn có thể nhập tồn kho sau.
                </div>
              )}
            </div>
          )}

           <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <Pill size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              {t('products.form.sections.pharmacy')}
            </h3>

            {isMedicineCategory && missingMedicineFields.length > 0 && (
              <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Nên bổ sung đầy đủ thông tin thuốc: {missingMedicineFields.join(', ')}.
              </div>
            )}

            {formData.requiresPrescription && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Đây là thuốc cần kiểm soát khi bán. Hệ thống hiện chưa có trường ghi chú hoặc nhóm thuốc riêng trong form sản phẩm.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.activeIngredient')}</label>
                <input type="text" name="activeIngredient" value={formData.activeIngredient} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.activeIngredient')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.dosageForm')}</label>
                <select name="dosageForm" value={formData.dosageForm} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  {DOSAGE_FORMS.map((form) => (
                    <option key={form} value={form} className="bg-card text-foreground">
                      {form}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.strength')}</label>
                <input type="text" name="strength" value={formData.strength} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.strength')} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.registrationNumber')}</label>
                <input type="text" name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground" placeholder={t('products.form.placeholders.registrationNumber')} />
              </div>

              <div className="flex items-center pt-4 md:col-span-2">
                <label className="flex items-center text-sm font-bold text-red-600 dark:text-red-400 cursor-pointer">
                  <input type="checkbox" name="requiresPrescription" checked={formData.requiresPrescription} onChange={handleChange} className="w-5 h-5 mr-2 rounded border-border bg-muted/40 text-red-600 dark:text-red-400 focus:ring-red-500" />
                  {t('products.form.labels.requiresPrescription')}
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">{t('products.form.sections.categorization')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2"><RequiredLabel>{t('products.fields.category')}</RequiredLabel></label>
                <select name="categoryId" value={formData.categoryId} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  <option value="" className="bg-card text-foreground">{t('products.form.placeholders.selectCategory')}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-card text-foreground">
                      {cat.name}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.categoryId} />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">{t('products.fields.brand')}</label>
                <select name="brandId" value={formData.brandId} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground">
                  <option value="" className="bg-card text-foreground">Không có thương hiệu</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id} className="bg-card text-foreground">
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6 flex items-center">
              <ImagePlus size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
              Ảnh sản phẩm
            </h3>

            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Vui lòng đảm bảo ảnh đúng với sản phẩm đang tạo.
              </div>

              <div className="overflow-hidden rounded-2xl border border-border bg-muted/20">
                <div className="aspect-square w-full bg-muted/30">
                  {localImagePreview || formData.imageUrl ? (
                    imagePreviewError ? (
                      <div className="flex h-full items-center justify-center text-sm font-medium text-muted-foreground">
                        Không thể tải ảnh
                      </div>
                    ) : (
                      <img
                        src={
                          localImagePreview ||
                          normalizeCatalogImageUrl(formData.imageUrl) ||
                          formData.imageUrl
                        }
                        alt={formData.imageAlt || formData.name || 'Ảnh sản phẩm'}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        onError={() => setImagePreviewError(true)}
                      />
                    )
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      Chưa có ảnh xem trước
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
                  <span>{formData.imageFile ? 'Đang ưu tiên ảnh upload' : formData.imageUrl ? 'Đang dùng ảnh từ URL' : 'Chưa chọn ảnh'}</span>
                  <div className="flex items-center gap-2">
                    <AppButton type="button" variant="outline" onClick={handleChangeImage} className="px-3 py-2 text-xs font-semibold">
                      Đổi ảnh
                    </AppButton>
                    <AppButton type="button" variant="outline" onClick={handleRemoveImage} className="px-3 py-2 text-xs font-semibold">
                      Xóa ảnh
                    </AppButton>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Tải ảnh từ máy</label>
                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileChange}
                  className="block w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:font-semibold file:text-primary-foreground"
                />
                <p className="mt-1 text-xs text-muted-foreground">JPG, PNG hoặc WebP; tối đa 5 MB. Nếu có cả upload và URL, hệ thống sẽ ưu tiên ảnh upload.</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">URL ảnh</label>
                <input
                  type="text"
                  inputMode="url"
                  name="imageUrl"
                  value={formData.imageUrl || ''}
                  onChange={handleImageUrlChange}
                  onBlur={handleImageUrlBlur}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder="https://example.com/anh-san-pham.jpg"
                />
                <FieldError message={errors.imageUrl} />
              </div>

              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Mô tả ảnh</label>
                <input
                  type="text"
                  name="imageAlt"
                  value={formData.imageAlt || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none text-foreground"
                  placeholder={formData.name || 'Tên sản phẩm'}
                />
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm text-foreground">
            <h3 className="text-lg font-bold text-foreground mb-6">{t('products.form.sections.inventoryIds')}</h3>

            <div className="space-y-4">
                            <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="block text-sm font-bold text-muted-foreground"><RequiredLabel>{t('products.fields.sku')}</RequiredLabel></label>
                  <button type="button" onClick={handleGenerateSku} className="text-xs font-semibold text-primary hover:underline">Tạo SKU</button>
                </div>
                <input type="text" name="sku" value={formData.sku} onChange={handleChange} required className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono uppercase text-foreground" placeholder={`${codePrefix}-20260609-001`} />
                <p className="mt-2 text-xs text-muted-foreground">Mẫu gợi ý: {codePrefix}-YYYYMMDD-001</p>
                <FieldError message={errors.sku} />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="block text-sm font-bold text-muted-foreground">{t('products.fields.barcode')}</label>
                  <button type="button" onClick={handleGenerateBarcode} className="text-xs font-semibold text-primary hover:underline">Tạo barcode</button>
                </div>
                <input type="text" inputMode="numeric" name="barcode" value={formData.barcode} onChange={handleChange} className="w-full px-4 py-2.5 bg-muted/40 border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring transition-all outline-none font-mono text-foreground" placeholder="8932606090001" />
                <p className="mt-2 text-xs text-muted-foreground">Barcode là tùy chọn. Nếu nhập, hệ thống vẫn kiểm tra trùng.</p>
                <FieldError message={errors.barcode} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex justify-end space-x-4 border-t border-border bg-background/95 pt-6 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <AppButton type="button" onClick={onCancel} variant="outline" className="px-6 font-bold">
          {t('products.form.actions.cancel')}
        </AppButton>
        <AppButton type="submit" disabled={isSubmitDisabled} loading={isLoading} className="px-8 font-bold shadow-lg shadow-blue-500/10">
          <Save size={20} className="mr-2" />
          {isLoading
            ? initialData
              ? 'Đang cập nhật...'
              : 'Đang tạo...'
            : initialData
              ? t('products.form.actions.update')
              : t('products.form.actions.create')}
        </AppButton>
      </div>
    </form>
  );
};

export default ProductForm;
